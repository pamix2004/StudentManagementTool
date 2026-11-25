package pawel.michon.timeManagement.helper_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

//Sent to core-service when Expo rejected a token with DeviceNotRegistered, e.g. { "expo_push_token": "..." }.
//Must match InvalidPushTokenDto in core-service
public record InvalidPushTokenDto(@JsonProperty("expo_push_token") String expoPushToken) {
}
