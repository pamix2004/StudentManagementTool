package pawel.michon.timeManagement.core_service.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCrypt;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.EmailDto;
import pawel.michon.timeManagement.core_service.dto.MqMessage;
import pawel.michon.timeManagement.core_service.entity.Token;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.mqRabbit.MQConfig;
import pawel.michon.timeManagement.core_service.repository.TokenRepository;
import pawel.michon.timeManagement.core_service.repository.UserRepository;
import pawel.michon.timeManagement.core_service.util.JwtService;
import pawel.michon.timeManagement.core_service.util.PasswordEnforcer;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class AuthenticationServiceTest {

    private static final String BASE_URL = "http://web.test";
    private static final String EMAIL = "student@example.com";

    private final UserRepository userRepository = mock(UserRepository.class);
    private final TokenRepository tokenRepository = mock(TokenRepository.class);
    private final RabbitTemplate rabbitTemplate = mock(RabbitTemplate.class);
    private final JwtService jwtService = new JwtService();
    private final AuthenticationService service = new AuthenticationService();

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(jwtService, "secretKey", "test-secret-key-that-is-at-least-32-bytes-long");
        service.userRepository = userRepository;
        service.tokenRepository = tokenRepository;
        service.rabbitTemplate = rabbitTemplate;
        service.jwtService = jwtService;
        service.passwordEnforcer = new PasswordEnforcer();
        ReflectionTestUtils.setField(service, "webAppBaseUrl", BASE_URL);
        service.init();
    }

    private User user(int id, boolean verified, String password) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setEmail(EMAIL);
        user.setVerified(verified);
        user.setPassword(BCrypt.hashpw(password, BCrypt.gensalt(4)));
        return user;
    }

    private EmailDto sentEmail() {
        ArgumentCaptor<Object> message = ArgumentCaptor.forClass(Object.class);
        verify(rabbitTemplate).convertAndSend(eq(MQConfig.HELPER_QUEUE), message.capture());
        return (EmailDto) ((MqMessage) message.getValue()).details();
    }

    private String tokenFromLink(String body) {
        int start = body.indexOf("token=") + "token=".length();
        int end = body.indexOf('\n', start);
        if (end == -1) {
            end = body.length();
        }
        return body.substring(start, end);
    }

    @Test
    void registerNewEmailCreatesAccountAndSendsActivationLink() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 5);
            return saved;
        });

        service.register(EMAIL, "secret");

        verify(userRepository).save(argThat(saved -> !saved.getVerified() && BCrypt.checkpw("secret", saved.getPassword())));
        EmailDto email = sentEmail();
        assertEquals("ACCOUNT_ACTIVATION", email.type());
        assertTrue(email.body().startsWith(BASE_URL + "/core-service/activateAccount?token="));
    }

    @Test
    void registerNotActivatedEmailSendsResetLinkAndIgnoresPassword() {
        User existing = user(5, false, "first-password");
        String originalHash = existing.getPassword();
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(existing));

        service.register(EMAIL, "attacker-password");

        assertEquals(originalHash, existing.getPassword());
        verify(userRepository, never()).save(any());
        EmailDto email = sentEmail();
        assertEquals("PASSWORD_RESET", email.type());
        assertTrue(email.body().contains(BASE_URL + "/reset-password?token="));
    }

    @Test
    void registerActivatedEmailSendsRegistrationAttemptMail() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user(5, true, "password")));

        service.register(EMAIL, "other-password");

        verify(userRepository, never()).save(any());
        EmailDto email = sentEmail();
        assertEquals("REGISTRATION_ATTEMPT", email.type());
        assertTrue(email.body().contains(BASE_URL + "/forgot-password"));
    }

    @Test
    void forgotPasswordForUnknownEmailSendsNothing() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

        service.forgotPassword(EMAIL);

        verify(rabbitTemplate, never()).convertAndSend(anyString(), any(Object.class));
    }

    @Test
    void resetPasswordSetsPasswordActivatesAccountAndRevokesSessions() {
        User existing = user(5, false, "old-password");
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(existing));
        when(userRepository.findById(5)).thenReturn(Optional.of(existing));
        Token session = new Token();
        when(tokenRepository.findByUserAndRevokedFalse(existing)).thenReturn(List.of(session));

        service.forgotPassword(EMAIL);
        String token = tokenFromLink(sentEmail().body());
        service.resetPassword(token, "new-password");

        assertTrue(BCrypt.checkpw("new-password", existing.getPassword()));
        assertTrue(existing.getVerified());
        assertTrue(session.isRevoked());

        // the password changed, so the same link can't be used a second time
        ResponseStatusException secondUse = assertThrows(ResponseStatusException.class,
                () -> service.resetPassword(token, "another-password"));
        assertEquals(HttpStatus.BAD_REQUEST, secondUse.getStatusCode());
        assertTrue(BCrypt.checkpw("new-password", existing.getPassword()));
    }

    @Test
    void resetPasswordRejectsActivationToken() {
        User existing = user(5, false, "password");
        String activationToken = jwtService.generateActivationToken(existing, 15);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.resetPassword(activationToken, "new-password"));
        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    @Test
    void loginOfNotActivatedAccountIsForbiddenOnlyWithCorrectPassword() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user(5, false, "password")));

        ResponseStatusException wrongPassword = assertThrows(ResponseStatusException.class,
                () -> service.login(EMAIL, "wrong"));
        assertEquals(HttpStatus.UNAUTHORIZED, wrongPassword.getStatusCode());

        ResponseStatusException correctPassword = assertThrows(ResponseStatusException.class,
                () -> service.login(EMAIL, "password"));
        assertEquals(HttpStatus.FORBIDDEN, correctPassword.getStatusCode());
        verify(tokenRepository, never()).save(any());
    }

    @Test
    void loginOfUnknownEmailIsUnauthorized() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.login(EMAIL, "password"));
        assertEquals(HttpStatus.UNAUTHORIZED, exception.getStatusCode());
    }

    @Test
    void refreshOfNotActivatedAccountIsUnauthorized() {
        Token token = new Token();
        token.setUser(user(5, false, "password"));
        when(tokenRepository.findByRefreshToken("refresh")).thenReturn(Optional.of(token));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.refreshJwtToken("refresh"));
        assertEquals(HttpStatus.UNAUTHORIZED, exception.getStatusCode());
    }
}
