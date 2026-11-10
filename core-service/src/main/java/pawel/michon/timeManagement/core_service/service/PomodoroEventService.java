package pawel.michon.timeManagement.core_service.service;

import com.zaxxer.hikari.HikariDataSource;
import com.zaxxer.hikari.HikariPoolMXBean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import pawel.michon.timeManagement.core_service.dto.PomodoroDto;

import java.io.IOException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Keeps one Server-Sent Events connection per open Pomodoro page (browser tab, device) and pushes
 * every timer change to all connections of that user, so e.g. stopping the alarm on one device stops it everywhere.
 * Connections are kept in memory, which works as long as only one core-service instance is running.
 * */
@Service
public class PomodoroEventService {

    static final String EVENT_NAME = "pomodoro";

    //Sent to a connection right before it is closed because the user opened a newer one over the limit.
    //The client must stop reconnecting on this event, otherwise its reconnect would push out another connection.
    static final String REPLACED_EVENT_NAME = "replaced";

    //Protects the server from a single user (or a buggy client) holding an unlimited number of open connections.
    //When the limit is reached the oldest connection is closed instead of rejecting the new one, because the oldest
    //is often a closed tab that has not been noticed yet, and the user should never be locked out.
    private static final int MAX_CONNECTIONS_PER_USER = 10;

    //After this time the connection is closed and the browser reconnects by itself, so forgotten connections do not pile up
    private static final long CONNECTION_TIMEOUT_MS = Duration.ofMinutes(30).toMillis();

    //Idle connections are closed by proxies, and a closed tab is only noticed when something is sent to it
    private static final long HEARTBEAT_INTERVAL_MS = 10_000;

    private static final Logger log = LoggerFactory.getLogger(PomodoroEventService.class);

    private final Map<Integer, List<SseEmitter>> emittersByUser = new ConcurrentHashMap<>();

    //Only used to print how busy the database connection pool is
    private final HikariDataSource dataSource;

    public PomodoroEventService(HikariDataSource dataSource) {
        this.dataSource = dataSource;
    }

    public SseEmitter subscribe(Integer userId) {
        SseEmitter emitter = new SseEmitter(CONNECTION_TIMEOUT_MS);
        List<SseEmitter> evicted = new ArrayList<>();

        //compute() runs atomically for one key, so it cannot clash with remove() for the same user
        emittersByUser.compute(userId, (id, emitters) -> {
            if (emitters == null) {
                emitters = new CopyOnWriteArrayList<>();
            }
            //The list is in the order the connections were opened, so index 0 is the oldest
            while (emitters.size() >= MAX_CONNECTIONS_PER_USER) {
                evicted.add(emitters.remove(0));
            }
            emitters.add(emitter);
            return emitters;
        });

        emitter.onCompletion(() -> remove(userId, emitter));
        emitter.onError(error -> remove(userId, emitter));
        //Ending the response normally lets the browser reconnect instead of getting an error status
        emitter.onTimeout(emitter::complete);

        //Closed only after compute() has finished: complete() triggers onCompletion -> remove(), which must not
        //run inside compute() for the same key (ConcurrentHashMap does not allow that), and sending is slow I/O
        for (SseEmitter oldEmitter : evicted) {
            closeAsReplaced(oldEmitter);
        }
        if (!evicted.isEmpty()) {
            log.info("Closed {} oldest SSE connection(s) of user {}, limit is {}",
                    evicted.size(), userId, MAX_CONNECTIONS_PER_USER);
        }

        logConnectionStats("SSE connection opened", userId);
        return emitter;
    }

    private void closeAsReplaced(SseEmitter emitter) {
        try {
            //The browser ignores an event without data, so some data has to be sent
            emitter.send(SseEmitter.event().name(REPLACED_EVENT_NAME).data("replaced"));
        } catch (IOException | IllegalStateException e) {
            //The tab is already closed, nothing to tell it
        }
        emitter.complete();
    }

    //Sends the timer to a single connection, e.g. the current state right after it was opened
    public void sendTo(Integer userId, SseEmitter emitter, PomodoroDto pomodoro) {
        try {
            emitter.send(SseEmitter.event().name(EVENT_NAME).data(pomodoro, MediaType.APPLICATION_JSON));
        } catch (IOException | IllegalStateException e) {
            //The tab was closed or the connection already ended
            remove(userId, emitter);
        }
    }

    //Sends the timer to every open connection of the user
    public void sendToUser(Integer userId, PomodoroDto pomodoro) {
        List<SseEmitter> emitters = emittersByUser.get(userId);
        if (emitters == null) {
            return;
        }
        for (SseEmitter emitter : emitters) {
            sendTo(userId, emitter, pomodoro);
        }
    }

    //A comment line (": ping") is ignored by the browser but keeps the connection open
    @Scheduled(fixedRate = HEARTBEAT_INTERVAL_MS)
    public void sendHeartbeat() {
        for (Map.Entry<Integer, List<SseEmitter>> entry : emittersByUser.entrySet()) {
            for (SseEmitter emitter : entry.getValue()) {
                try {
                    emitter.send(SseEmitter.event().comment("ping"));
                } catch (IOException | IllegalStateException e) {
                    remove(entry.getKey(), emitter);
                }
            }
        }
    }

    private void remove(Integer userId, SseEmitter emitter) {
        //remove() can be called more than once for the same connection (e.g. onError and then onCompletion),
        //so the stats are printed only when the connection was really removed
        boolean[] removed = {false};
        emittersByUser.computeIfPresent(userId, (id, emitters) -> {
            removed[0] = emitters.remove(emitter);
            if (emitters.isEmpty()) {
                return null;
            }
            return emitters;
        });
        if (removed[0]) {
            logConnectionStats("SSE connection closed", userId);
        }
    }

    //Prints the number of open SSE connections (all and of this user) and the state of the database connection pool
    private void logConnectionStats(String reason, Integer userId) {
        int totalConnections = 0;
        for (List<SseEmitter> emitters : emittersByUser.values()) {
            totalConnections += emitters.size();
        }

        int userConnections = 0;
        List<SseEmitter> userEmitters = emittersByUser.get(userId);
        if (userEmitters != null) {
            userConnections = userEmitters.size();
        }

        log.info("{} (user {}): SSE connections total={}, for this user={}",
                reason, userId, totalConnections, userConnections);

        //Null until the pool has started, which happens on the first query
        HikariPoolMXBean pool = dataSource.getHikariPoolMXBean();
        if (pool == null) {
            log.info("Database pool not started yet");
            return;
        }
        log.info("Database pool: active (in use)={}, idle={}, total={}, max={}, threads waiting for a connection={}",
                pool.getActiveConnections(), pool.getIdleConnections(), pool.getTotalConnections(),
                dataSource.getMaximumPoolSize(), pool.getThreadsAwaitingConnection());
    }
}
