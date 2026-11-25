package pawel.michon.timeManagement.core_service;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.entity.ExpoPushToken;
import pawel.michon.timeManagement.core_service.repository.ExpoPushTokenRepository;
import pawel.michon.timeManagement.core_service.service.PushTokenService;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PushTokenServiceTest {

    private final ExpoPushTokenRepository repository = mock(ExpoPushTokenRepository.class);
    private final PushTokenService service = new PushTokenService(repository);

    @Test
    void registerTrimsAndUpsertsToken() {
        service.registerToken(7, "  ExponentPushToken[abc]  ");

        verify(repository).upsert(7, "ExponentPushToken[abc]");
    }

    @Test
    void registerRejectsTokenThatIsNotFromExpo() {
        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.registerToken(7, "abc"));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(repository, never()).upsert(any(), any());
    }

    @Test
    void registerRejectsEmptyToken() {
        assertThrows(ResponseStatusException.class, () -> service.registerToken(7, null));
        assertThrows(ResponseStatusException.class, () -> service.registerToken(7, " "));
    }

    @Test
    void unregisterDeletesOnlyTokenOfThisUser() {
        service.unregisterToken(7, "ExponentPushToken[abc]");

        verify(repository).deleteByTokenAndUserId("ExponentPushToken[abc]", 7);
    }

    @Test
    void getTokensOfUserReturnsTokenStrings() {
        ExpoPushToken first = new ExpoPushToken();
        first.setExpoPushToken("ExponentPushToken[a]");
        first.setUserId(7);
        ExpoPushToken second = new ExpoPushToken();
        second.setExpoPushToken("ExponentPushToken[b]");
        second.setUserId(7);
        when(repository.findByUserId(7)).thenReturn(List.of(first, second));

        assertEquals(List.of("ExponentPushToken[a]", "ExponentPushToken[b]"), service.getTokensOfUser(7));
    }
}
