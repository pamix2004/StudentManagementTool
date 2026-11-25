package pawel.michon.timeManagement.core_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

//Read from the invalid push token queue, e.g. { "expo_push_token": "ExponentPushToken[xxxxxxxx]" }.
//Must match InvalidPushTokenDto in helper-service
public record InvalidPushTokenDto(@JsonProperty("expo_push_token") String expoPushToken) {
}
