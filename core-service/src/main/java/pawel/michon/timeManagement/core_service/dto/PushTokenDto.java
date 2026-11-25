package pawel.michon.timeManagement.core_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

//Body of PUT and DELETE /core-service/push-tokens, e.g. { "expo_push_token": "ExponentPushToken[xxxxxxxx]" }
public record PushTokenDto(@JsonProperty("expo_push_token") String expoPushToken) {
}
