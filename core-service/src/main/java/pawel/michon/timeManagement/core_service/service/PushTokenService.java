package pawel.michon.timeManagement.core_service.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.entity.ExpoPushToken;
import pawel.michon.timeManagement.core_service.repository.ExpoPushTokenRepository;

import java.util.ArrayList;
import java.util.List;

/**
 * Keeps the Expo push tokens of the users' Android devices.
 * Added on login and every app start, removed on logout and when Expo says the app was uninstalled.
 * */
@Service
public class PushTokenService {

    private static final Logger log = LoggerFactory.getLogger(PushTokenService.class);

    private static final int MAX_TOKEN_LENGTH = 255;

    private final ExpoPushTokenRepository expoPushTokenRepository;

    public PushTokenService(ExpoPushTokenRepository expoPushTokenRepository) {
        this.expoPushTokenRepository = expoPushTokenRepository;
    }

    //Safe to call again with the same token, it only moves the token to this user when someone else had it
    @Transactional
    public void registerToken(Integer userId, String token) {
        String validToken = validateToken(token);
        expoPushTokenRepository.upsert(userId, validToken);
    }

    //Does nothing when the token is unknown or belongs to another user, so logging out twice is not an error
    @Transactional
    public void unregisterToken(Integer userId, String token) {
        String validToken = validateToken(token);
        expoPushTokenRepository.deleteByTokenAndUserId(validToken, userId);
    }

    //Called when Expo answered DeviceNotRegistered, the app was uninstalled or the token is no longer valid
    @Transactional
    public void removeInvalidToken(String token) {
        if (token == null || token.isBlank()) {
            return;
        }
        int deleted = expoPushTokenRepository.deleteByToken(token.trim());
        log.info("Removed invalid push token {}, deleted rows: {}", token, deleted);
    }

    @Transactional(readOnly = true)
    public List<String> getTokensOfUser(Integer userId) {
        List<String> tokens = new ArrayList<>();
        for (ExpoPushToken expoPushToken : expoPushTokenRepository.findByUserId(userId)) {
            tokens.add(expoPushToken.getExpoPushToken());
        }
        return tokens;
    }

    //Expo tokens look like ExponentPushToken[xxxxxxxx], anything else would only be rejected by Expo later
    private String validateToken(String token) {
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "expo_push_token must not be empty");
        }
        String trimmed = token.trim();
        if (trimmed.length() > MAX_TOKEN_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "expo_push_token is too long");
        }
        boolean hasExpoFormat = (trimmed.startsWith("ExponentPushToken[") || trimmed.startsWith("ExpoPushToken["))
                && trimmed.endsWith("]");
        if (!hasExpoFormat) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "expo_push_token is not an Expo push token");
        }
        return trimmed;
    }
}
