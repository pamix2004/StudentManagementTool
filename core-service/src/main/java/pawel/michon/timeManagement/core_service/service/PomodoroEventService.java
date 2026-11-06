package pawel.michon.timeManagement.core_service.service;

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

    private final Map<Integer, List<SseEmitter>> emittersByUser = new ConcurrentHashMap<>();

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
        emittersByUser.computeIfPresent(userId, (id, emitters) -> {
            emitters.remove(emitter);
            if (emitters.isEmpty()) {
                return null;
            }
            return emitters;
        });
    }
}
