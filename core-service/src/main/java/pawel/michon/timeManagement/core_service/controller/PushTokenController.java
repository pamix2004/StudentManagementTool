package pawel.michon.timeManagement.core_service.controller;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pawel.michon.timeManagement.core_service.dto.PushTokenDto;
import pawel.michon.timeManagement.core_service.service.PushTokenService;

/**
 * Called by the Android app only, the website has no push token.
 * The token is sent in the body instead of the path, because its "[" and "]" would have to be encoded in a URL.
 * */
@RestController
@RequestMapping("/core-service/push-tokens")
public class PushTokenController {

    private final PushTokenService pushTokenService;

    public PushTokenController(PushTokenService pushTokenService) {
        this.pushTokenService = pushTokenService;
    }

    //Called after login and on every app start. PUT, because sending the same token again changes nothing
    @PutMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> registerPushToken(@RequestHeader("x-user-id") Integer userId,
                                                  @RequestBody PushTokenDto pushTokenDto) {
        pushTokenService.registerToken(userId, pushTokenDto.expoPushToken());
        return ResponseEntity.noContent().build();
    }

    //Called on logout, before the app forgets its JWT. 204 also when the token was not stored
    @DeleteMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> unregisterPushToken(@RequestHeader("x-user-id") Integer userId,
                                                    @RequestBody PushTokenDto pushTokenDto) {
        pushTokenService.unregisterToken(userId, pushTokenDto.expoPushToken());
        return ResponseEntity.noContent().build();
    }
}
