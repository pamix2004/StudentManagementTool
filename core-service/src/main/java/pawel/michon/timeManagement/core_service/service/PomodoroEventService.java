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

    //After this time the connection is closed and the browser reconnects by itself, so forgotten connections do not pile up
    private static final long CONNECTION_TIMEOUT_MS = Duration.ofMinutes(30).toMillis();

    //Idle connections are closed by proxies, and a closed tab is only noticed when something is sent to it
    private static final long HEARTBEAT_INTERVAL_MS = 20_000;

    private static final Logger log = LoggerFactory.getLogger(PomodoroEventService.class);

    private final Map<Integer, List<SseEmitter>> emittersByUser = new ConcurrentHashMap<>();

    //Only used to print how busy the database connection pool is
    private final HikariDataSource dataSource;

    public PomodoroEventService(HikariDataSource dataSource) {
        this.dataSource = dataSource;
    }

    public SseEmitter subscribe(Integer userId) {
        SseEmitter emitter = new SseEmitter(CONNECTION_TIMEOUT_MS);

        //compute() runs atomically for one key, so it cannot clash with remove() for the same user
        emittersByUser.compute(userId, (id, emitters) -> {
            if (emitters == null) {
                emitters = new CopyOnWriteArrayList<>();
            }
            emitters.add(emitter);
            return emitters;
        });

        emitter.onCompletion(() -> remove(userId, emitter));
        emitter.onError(error -> remove(userId, emitter));
        //Ending the response normally lets the browser reconnect instead of getting an error status
        emitter.onTimeout(emitter::complete);
        logConnectionStats("SSE connection opened", userId);
        return emitter;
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
