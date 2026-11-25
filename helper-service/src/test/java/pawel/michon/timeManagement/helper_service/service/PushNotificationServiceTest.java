package pawel.michon.timeManagement.helper_service.service;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class PushNotificationServiceTest {

    private static final String TOKEN = "ExponentPushToken[abc]";

    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final PushNotificationService service = new PushNotificationService(builder);

    //No title and no body, otherwise Android shows a notification instead of running the background task
    @Test
    void sendsDataOnlyPushWithHighPriority() {
        server.expect(requestTo(PushNotificationService.EXPO_PUSH_URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(content().json("""
                        {"to":"ExponentPushToken[abc]","data":{"type":"pomodoro-sync"},"priority":"high"}
                        """, true))
                .andRespond(withSuccess("""
                        {"data":{"status":"ok","id":"ticket-1"}}
                        """, MediaType.APPLICATION_JSON));

        assertEquals(PushResult.SENT, service.sendDataNotification(TOKEN, "pomodoro-sync"));
        server.verify();
    }

    @Test
    void deviceNotRegisteredIsReported() {
        server.expect(requestTo(PushNotificationService.EXPO_PUSH_URL))
                .andRespond(withSuccess("""
                        {"data":{"status":"error","message":"not registered","details":{"error":"DeviceNotRegistered"}}}
                        """, MediaType.APPLICATION_JSON));

        assertEquals(PushResult.DEVICE_NOT_REGISTERED, service.sendDataNotification(TOKEN, "pomodoro-sync"));
    }

    //Only DeviceNotRegistered means the token is dead, other errors keep it
    @Test
    void otherRejectionFails() {
        server.expect(requestTo(PushNotificationService.EXPO_PUSH_URL))
                .andRespond(withSuccess("""
                        {"data":{"status":"error","message":"too big","details":{"error":"MessageTooBig"}}}
                        """, MediaType.APPLICATION_JSON));

        assertEquals(PushResult.FAILED, service.sendDataNotification(TOKEN, "pomodoro-sync"));
    }

    @Test
    void serverErrorDoesNotThrow() {
        server.expect(requestTo(PushNotificationService.EXPO_PUSH_URL)).andRespond(withServerError());

        assertEquals(PushResult.FAILED, service.sendDataNotification(TOKEN, "pomodoro-sync"));
    }
}
