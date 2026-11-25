package pawel.michon.timeManagement.helper_service.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;

import java.time.Duration;
import java.util.Map;

/**
 * Sends data-only push notifications through the Expo Push API.
 * A data-only push has no title and no body, so the phone shows nothing, it only runs the handler for "type"
 * (see dataNotifications.ts in the Android app), also when the app is in the background or closed.
 * */
@Service
public class PushNotificationService {

    static final String EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

    //Tells the Android app to read the Pomodoro timer from core-service again and reschedule its alarm
    public static final String POMODORO_SYNC = "pomodoro-sync";

    private static final Duration TIMEOUT = Duration.ofSeconds(10);

    private static final Logger log = LoggerFactory.getLogger(PushNotificationService.class);

    private final RestClient restClient;

    @Autowired
    public PushNotificationService() {
        this(RestClient.builder().requestFactory(createRequestFactory()));
    }

    //Used by tests to send the requests to a mock server
    PushNotificationService(RestClient.Builder restClientBuilder) {
        this.restClient = restClientBuilder.build();
    }

    //Without timeouts a slow Expo server would block the RabbitMQ listener thread
    private static SimpleClientHttpRequestFactory createRequestFactory() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(TIMEOUT);
        factory.setReadTimeout(TIMEOUT);
        return factory;
    }

    /**
     * Sends { "type": type } to the device. Never throws: a failed push is only logged, because throwing
     * would put the RabbitMQ message back on the queue and it would be redelivered forever.
     * Returns DEVICE_NOT_REGISTERED when the token should be deleted.
     * */
    public PushResult sendDataNotification(String exponentPushToken, String type) {
        //"high" makes Android deliver it right away, also in battery saving mode, and lets the app run code
        Map<String, Object> body = Map.of(
                "to", exponentPushToken,
                "data", Map.of("type", type),
                "priority", "high");

        JsonNode response;
        try {
            response = restClient.post()
                    .uri(EXPO_PUSH_URL)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientException e) {
            log.warn("Could not send push {} to {}", type, exponentPushToken, e);
            return PushResult.FAILED;
        }

        //Expo answers 200 also when it rejects the push, e.g. { "data": { "status": "error", "message": "...",
        //"details": { "error": "DeviceNotRegistered" } } } when the app was uninstalled
        if (response == null) {
            log.warn("Expo sent an empty answer to push {} to {}", type, exponentPushToken);
            return PushResult.FAILED;
        }
        JsonNode ticket = response.path("data");
        if (!"ok".equals(ticket.path("status").asString(""))) {
            log.warn("Expo rejected push {} to {}: {}", type, exponentPushToken, response);
            if ("DeviceNotRegistered".equals(ticket.path("details").path("error").asString(""))) {
                return PushResult.DEVICE_NOT_REGISTERED;
            }
            return PushResult.FAILED;
        }
        log.info("Push {} sent to {}, ticket id {}", type, exponentPushToken, ticket.path("id").asString(""));
        return PushResult.SENT;
    }
}
