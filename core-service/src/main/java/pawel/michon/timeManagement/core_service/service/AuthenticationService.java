package pawel.michon.timeManagement.core_service.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.annotation.PostConstruct;
import org.apache.catalina.util.StandardSessionIdGenerator;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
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
import pawel.michon.timeManagement.core_service.mqRabbit.MQConfig;
import pawel.michon.timeManagement.core_service.repository.TokenRepository;
import pawel.michon.timeManagement.core_service.repository.UserRepository;
import pawel.michon.timeManagement.core_service.util.JwtService;
import pawel.michon.timeManagement.core_service.util.NetworkUtility;

import java.time.LocalDateTime;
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

    private static final int ACCESS_TOKEN_VALIDITY_MINUTES = 15;
    private static final int REFRESH_TOKEN_GRACE_PERIOD_SECONDS = 30;
    private static final String ACCOUNT_ACTIVATION_MAIL_TYPE = "ACCOUNT_ACTIVATION";
    private static final int ACTIVATION_TOKEN_VALIDITY_MINUTES = 15;
    private static final String INVALID_ACTIVATION_LINK_MESSAGE = "This activation link is invalid.";

    //base url of the web app that the activation link points to, e.g. http://10.10.10.167:3000
    //empty in application.properties = built from the local network IP of this computer at startup
    @Value("${app.activationLinkBaseUrl}")
    private String activationLinkBaseUrl;
    @Value("${app.webAppPort}")
    private int webAppPort;

    @PostConstruct
    void resolveActivationLinkBaseUrl(){
        if(activationLinkBaseUrl == null || activationLinkBaseUrl.isBlank()){
            activationLinkBaseUrl = "http://" + NetworkUtility.getLocalIpAddress() + ":" + webAppPort;
        }
        log.info("Activation links point to {}", activationLinkBaseUrl);
    }

    @Transactional
    public LoginDto login(String email, String unhashedPassword){
        //same response for unknown email and wrong password, so nobody can probe which emails are registered
        User user = userRepository.findByEmail(email).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        String storedHash = user.getPassword();

        //BCrypt.checkpw reads the salt from the stored hash, hashes the given password with it and compares
        if(storedHash == null || !BCrypt.checkpw(unhashedPassword, storedHash)){
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        //credentials are valid, generate a token valid for 15 minutes with sub = user id and is_activated from the database
        Token newToken = createRefreshToken(user);
        String access_token = jwtService.generateToken(user,ACCESS_TOKEN_VALIDITY_MINUTES);

        return new LoginDto(newToken.getRefreshToken(),access_token);
    }

    /**
     * Exchanges a refresh token for a new access token and a new refresh token, the used refresh token gets revoked.
     * A revoked token is still accepted for 30 seconds after it was revoked and then returns the same replacement token,
     * so parallel requests (e.g. two tabs refreshing at once) don't log the user out.
     * */
    @Transactional
    public LoginDto refreshJwtToken(String refreshToken){
        Token token = tokenRepository.findByRefreshToken(refreshToken).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Invalid refresh token"));

        //user is read from the database, so is_activated in the new access token reflects the current account status
        User user = token.getUser();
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
     * Publishes an ACCOUNT_ACTIVATION email message to the helper-service queue, the email address is read from the database by user id
     * */
    public void sendActivationMail(Integer userId){
        User user = userRepository.findById(userId).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "User not found"));

        //the link opens the activation page of the web app, which sends the token to POST /core-service/activateAccount
        String activationToken = jwtService.generateActivationToken(user, ACTIVATION_TOKEN_VALIDITY_MINUTES);
        String body = activationLinkBaseUrl + "/core-service/activateAccount?token=" + activationToken;

        EmailDto emailDto = new EmailDto(ACCOUNT_ACTIVATION_MAIL_TYPE, user.getEmail(), body);
        rabbitTemplate.convertAndSend(MQConfig.HELPER_QUEUE, MqMessage.email(emailDto));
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
        Integer userId = jwtService.getActivationUserId(claims);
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
                    "This activation link has expired. Log in and request a new activation email.");
        }

        user.setVerified(true);
        //no save() needed, user is a managed entity so the change is written when the transaction commits
        return AccountActivationStatus.ACTIVATED;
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
