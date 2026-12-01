package pawel.michon.timeManagement.core_service.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.annotation.PostConstruct;
import org.apache.catalina.util.StandardSessionIdGenerator;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCrypt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.AccountActivationStatus;
import pawel.michon.timeManagement.core_service.dto.EmailDto;
import pawel.michon.timeManagement.core_service.dto.MqMessage;
import pawel.michon.timeManagement.core_service.dto.LoginDto;
import pawel.michon.timeManagement.core_service.entity.Token;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.exception.InvalidPasswordException;
import pawel.michon.timeManagement.core_service.mqRabbit.MQConfig;
import pawel.michon.timeManagement.core_service.repository.TokenRepository;
import pawel.michon.timeManagement.core_service.repository.UserRepository;
import pawel.michon.timeManagement.core_service.util.JwtService;
import pawel.michon.timeManagement.core_service.util.NetworkUtility;
import pawel.michon.timeManagement.core_service.util.PasswordEnforcer;

import java.time.LocalDateTime;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class AuthenticationService {
    private static final Logger log = LoggerFactory.getLogger(AuthenticationService.class);

    @Autowired
    UserRepository userRepository;
    @Autowired
    TokenRepository tokenRepository;
    @Autowired
    JwtService jwtService;
    @Autowired
    RabbitTemplate rabbitTemplate;
    @Autowired
    PasswordEnforcer passwordEnforcer;

    private static final int ACCESS_TOKEN_VALIDITY_MINUTES = 15;
    private static final int REFRESH_TOKEN_GRACE_PERIOD_SECONDS = 30;
    private static final int BCRYPT_COST = 12;

    private static final String ACCOUNT_ACTIVATION_MAIL_TYPE = "ACCOUNT_ACTIVATION";
    private static final String PASSWORD_RESET_MAIL_TYPE = "PASSWORD_RESET";
    private static final String REGISTRATION_ATTEMPT_MAIL_TYPE = "REGISTRATION_ATTEMPT";

    private static final int ACTIVATION_TOKEN_VALIDITY_MINUTES = 15;
    private static final int PASSWORD_RESET_TOKEN_VALIDITY_MINUTES = 15;

    private static final String INVALID_ACTIVATION_LINK_MESSAGE = "This activation link is invalid.";
    private static final String INVALID_RESET_LINK_MESSAGE = "This password reset link is invalid.";

    //base url of the web app that the links in emails point to, e.g. http://10.10.10.167:3000
    //empty in application.properties = built from the local network IP of this computer at startup
    @Value("${app.activationLinkBaseUrl}")
    private String webAppBaseUrl;
    @Value("${app.webAppPort}")
    private int webAppPort;

    //checked against when the email is unknown, so login takes as long as for a real account
    private String dummyPasswordHash;

    @PostConstruct
    void init(){
        if(webAppBaseUrl == null || webAppBaseUrl.isBlank()){
            webAppBaseUrl = "http://" + NetworkUtility.getLocalIpAddress() + ":" + webAppPort;
        }
        log.info("Links in emails point to {}", webAppBaseUrl);

        dummyPasswordHash = BCrypt.hashpw("dummy-password", BCrypt.gensalt(BCRYPT_COST));
    }

    /**
     * Only an activated account gets tokens. A not activated account answers 403 only when the password is correct,
     * so the answer says nothing new about the account to somebody who doesn't know its password.
     * */
    @Transactional
    public LoginDto login(String email, String unhashedPassword){
        Optional<User> foundUser = userRepository.findByEmail(email);

        //bcrypt runs for unknown emails as well, otherwise the faster answer would tell which emails are registered
        String storedHash = foundUser.map(User::getPassword).orElse(dummyPasswordHash);
        boolean passwordMatches = BCrypt.checkpw(unhashedPassword, storedHash);

        //same response for unknown email and wrong password, so nobody can probe which emails are registered
        if(foundUser.isEmpty() || !passwordMatches){
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        User user = foundUser.get();
        if(!user.getVerified()){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Your account is not activated yet. Open the link from the activation email. "
                            + "If it has expired, use \"Forgot password\" to get a new link.");
        }

        //credentials are valid, generate a token valid for 15 minutes with sub = user id and is_activated from the database
        Token newToken = createRefreshToken(user);
        String access_token = jwtService.generateToken(user,ACCESS_TOKEN_VALIDITY_MINUTES);

        return new LoginDto(newToken.getRefreshToken(),access_token);
    }

    /**
     * The caller always gets the same answer, whether the email is registered or not. What happens depends on the account:
     * - no account: it is created and an activation link is sent
     * - account not activated: a password reset link is sent (setting the password activates the account),
     *   the password from the form is ignored, so whoever registered the email first can't keep their password
     * - account activated: an email says somebody tried to register with it and links to "Forgot password"
     * Throws InvalidPasswordException for a weak password. That depends only on the password, so it reveals nothing.
     * Not @Transactional: save() commits on its own, so the email is only sent for a user that is really in the database.
     * */
    public void register(String email, String unhashedPassword){
        passwordEnforcer.checkPasswordStrength(unhashedPassword);

        //hashed in every case, so the answer takes about the same time whether the account exists or not
        String passwordHash = BCrypt.hashpw(unhashedPassword, BCrypt.gensalt(BCRYPT_COST));

        Optional<User> existingUser = userRepository.findByEmail(email);
        if(existingUser.isPresent()){
            User user = existingUser.get();
            if(user.getVerified()){
                sendRegistrationAttemptMail(user);
            }
            else{
                sendPasswordResetMail(user);
            }
            return;
        }

        User newUser = new User();
        newUser.setEmail(email);
        newUser.setPassword(passwordHash);
        newUser.setVerified(false);
        try{
            userRepository.save(newUser);
        } catch (DataIntegrityViolationException e) {
            //a parallel request registered the same email a moment ago, that request sends the activation email
            log.info("Registration of an email that was created by a parallel request");
            return;
        }
        sendActivationMail(newUser);
    }

    /**
     * Sends a password reset link when the email is registered, activated or not, and does nothing otherwise.
     * The caller always gets the same answer, so it can't be used to find out which emails are registered.
     * */
    public void forgotPassword(String email){
        userRepository.findByEmail(email).ifPresent(this::sendPasswordResetMail);
    }

    /**
     * Sets a new password from the reset link token (sub = user id, command = reset_password).
     * Opening the link proves the user owns the email address, so the account is activated as well.
     * All sessions of the user are revoked, so a device that knew the old password is logged out.
     * */
    @Transactional
    public void resetPassword(String token, String unhashedPassword){
        Claims claims;
        try {
            claims = jwtService.parseToken(token);
        } catch (ExpiredJwtException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "This password reset link has expired. Request a new one on the \"Forgot password\" page.");
        } catch (JwtException | IllegalArgumentException e) {
            //wrong signature, malformed or empty token
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, INVALID_RESET_LINK_MESSAGE);
        }

        //null when the token is not a reset token, e.g. somebody pasted an activation token
        Integer userId = jwtService.getCommandUserId(claims, JwtService.COMMAND_RESET_PASSWORD);
        if(userId == null){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, INVALID_RESET_LINK_MESSAGE);
        }

        //the user could have been deleted after the link was sent
        User user = userRepository.findById(userId).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.BAD_REQUEST, INVALID_RESET_LINK_MESSAGE));

        //the password was changed after this link was sent, e.g. the link was already used
        if(!jwtService.matchesCurrentPassword(claims, user)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "This password reset link has already been used. Request a new one on the \"Forgot password\" page.");
        }

        passwordEnforcer.checkPasswordStrength(unhashedPassword);

        user.setPassword(BCrypt.hashpw(unhashedPassword, BCrypt.gensalt(BCRYPT_COST)));
        user.setVerified(true);

        for(Token sessionToken : tokenRepository.findByUserAndRevokedFalse(user)){
            sessionToken.setRevoked(true);
        }
        //no save() needed, user and tokens are managed entities so the changes are written when the transaction commits
    }

    /**
     * Exchanges a refresh token for a new access token and a new refresh token, the used refresh token gets revoked.
     * A revoked token is still accepted for 30 seconds after it was revoked and then returns the same replacement token,
     * so parallel requests (e.g. two tabs refreshing at once) don't log the user out.
     * A not activated account gets no tokens, e.g. a session that was started before logins of such accounts were blocked.
     * */
    @Transactional
    public LoginDto refreshJwtToken(String refreshToken){
        Token token = tokenRepository.findByRefreshToken(refreshToken).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Invalid refresh token"));

        User user = token.getUser();
        if(!user.getVerified()){
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account is not activated");
        }

        String access_token = jwtService.generateToken(user,ACCESS_TOKEN_VALIDITY_MINUTES);

        if(token.isRevoked()){
            //a token revoked without a replacement (e.g. on logout) has no grace period
            Token replacement = token.getReplacedByToken();
            LocalDateTime gracePeriodEnd = token.getRefreshedAt() == null ? null
                    : token.getRefreshedAt().plusSeconds(REFRESH_TOKEN_GRACE_PERIOD_SECONDS);

            if(replacement == null || replacement.isRevoked() || gracePeriodEnd == null || LocalDateTime.now().isAfter(gracePeriodEnd)){
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token has been revoked");
            }
            return new LoginDto(replacement.getRefreshToken(),access_token);
        }

        Token newToken = createRefreshToken(user);
        token.setRevoked(true);
        token.setRefreshedAt(LocalDateTime.now());
        token.setReplacedByToken(newToken);
        //no save() needed, token is a managed entity so the changes are written when the transaction commits

        return new LoginDto(newToken.getRefreshToken(),access_token);
    }

    /**
     * Revokes the refresh token on logout, so it can no longer be exchanged for new tokens.
     * If the token was already rotated (e.g. another tab refreshed it a moment ago), the tokens that replaced it
     * are revoked as well, otherwise the session would stay alive through the replacement.
     * Unknown or already revoked tokens are not an error, so logging out twice does nothing.
     * */
    @Transactional
    public void logout(String refreshToken){
        Token token = tokenRepository.findByRefreshToken(refreshToken).orElse(null);

        while(token != null){
            if(!token.isRevoked()){
                //refreshedAt and replacedByToken stay null, so refreshJwtToken gives this token no grace period
                token.setRevoked(true);
            }
            token = token.getReplacedByToken();
        }
        //no save() needed, the tokens are managed entities so the changes are written when the transaction commits
    }

    /**
     * Activates the account of the user from the activation token (sub = user id, command = activate).
     * Clicking a link of an account that is already active is not an error, ALREADY_ACTIVATED is returned instead,
     * even when that link has expired in the meantime.
     * */
    @Transactional
    public AccountActivationStatus activateAccount(String token){
        Claims claims;
        boolean expired;
        try {
            claims = jwtService.parseToken(token);
            expired = false;
        } catch (ExpiredJwtException e) {
            //jjwt checks the signature before the expiry, so the claims of an expired token can still be trusted
            claims = e.getClaims();
            expired = true;
        } catch (JwtException | IllegalArgumentException e) {
            //wrong signature, malformed or empty token
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, INVALID_ACTIVATION_LINK_MESSAGE);
        }

        //null when the token is not an activation token, e.g. somebody pasted an access token
        Integer userId = jwtService.getCommandUserId(claims, JwtService.COMMAND_ACTIVATE);
        if(userId == null){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, INVALID_ACTIVATION_LINK_MESSAGE);
        }

        //the user could have been deleted after the link was sent
        User user = userRepository.findById(userId).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.BAD_REQUEST, INVALID_ACTIVATION_LINK_MESSAGE));

        if(user.getVerified()){
            return AccountActivationStatus.ALREADY_ACTIVATED;
        }

        if(expired){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "This activation link has expired. Use \"Forgot password\" to get a new link, "
                            + "setting a new password also activates your account.");
        }

        user.setVerified(true);
        //no save() needed, user is a managed entity so the change is written when the transaction commits
        return AccountActivationStatus.ACTIVATED;
    }

    /**
     * The link opens the activation page of the web app, which sends the token to POST /core-service/activateAccount
     * */
    private void sendActivationMail(User user){
        String activationToken = jwtService.generateActivationToken(user, ACTIVATION_TOKEN_VALIDITY_MINUTES);
        String body = webAppBaseUrl + "/core-service/activateAccount?token=" + activationToken;

        publishEmail(ACCOUNT_ACTIVATION_MAIL_TYPE, user, body);
    }

    /**
     * The link opens the reset password page of the web app, which sends the token and the new password
     * to POST /core-service/resetPassword
     * */
    private void sendPasswordResetMail(User user){
        String resetToken = jwtService.generatePasswordResetToken(user, PASSWORD_RESET_TOKEN_VALIDITY_MINUTES);
        String link = webAppBaseUrl + "/reset-password?token=" + resetToken;

        String body = "Use the link below to set a new password for your account. "
                + "If your account is not activated yet, setting a password also activates it.\n\n"
                + link + "\n\n"
                + "The link expires in " + PASSWORD_RESET_TOKEN_VALIDITY_MINUTES + " minutes and can be used once.\n"
                + "If you did not ask for this, you can ignore this email, your account stays as it is.";

        publishEmail(PASSWORD_RESET_MAIL_TYPE, user, body);
    }

    /**
     * Sent when somebody registers with the email of an activated account, the account itself is not changed
     * */
    private void sendRegistrationAttemptMail(User user){
        String body = "Somebody tried to register a new account with this email address, "
                + "but an account with this address already exists.\n\n"
                + "If it was you and you don't remember your password, you can set a new one here:\n"
                + webAppBaseUrl + "/forgot-password\n\n"
                + "If it wasn't you, you can ignore this email, your account has not been changed.";

        publishEmail(REGISTRATION_ATTEMPT_MAIL_TYPE, user, body);
    }

    //the helper-service queue sends the email, the type decides its subject
    private void publishEmail(String type, User user, String body){
        EmailDto emailDto = new EmailDto(type, user.getEmail(), body);
        rabbitTemplate.convertAndSend(MQConfig.HELPER_QUEUE, MqMessage.email(emailDto));
    }

    private Token createRefreshToken(User user){
        Token newToken = new Token();
        newToken.setRefreshToken(generateSessionId());
        newToken.setUser(user);
        return tokenRepository.save(newToken);
    }

    public String generateSessionId(){
        StandardSessionIdGenerator generator = new StandardSessionIdGenerator();
        String jsessionId = generator.generateSessionId();
        return jsessionId;
    }
}
