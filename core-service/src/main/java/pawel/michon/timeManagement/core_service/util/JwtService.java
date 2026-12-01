package pawel.michon.timeManagement.core_service.util;


import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtBuilder;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import pawel.michon.timeManagement.core_service.entity.User;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.Date;

@Service
public class JwtService {

    public static final String CLAIM_COMMAND = "command";
    public static final String COMMAND_ACTIVATE = "activate";
    public static final String COMMAND_RESET_PASSWORD = "reset_password";
    //Fingerprint of the password hash the user had when the reset link was sent, see generatePasswordResetToken
    public static final String CLAIM_PASSWORD_FINGERPRINT = "pwd";

    @Value("${app.secretKey}")
    private String secretKey;

    private static final long ONE_MINUTE_IN_MS = 60_000L; // 60 * 1000

    /**
     * @minutes specifies when token expires, counting from now
     * */
    public String generateToken(User user,int minutes) {
        long nowMillis = System.currentTimeMillis();
        Date now = new Date(nowMillis);
        Date expiration = new Date(nowMillis + minutes * ONE_MINUTE_IN_MS);

        // Convert boolean verified status to 1 or 0
        // Adjust user.isVerified() to match your actual User entity getter (e.g., user.getVerified())
        int isActivated = user.getVerified() ? 1 : 0;

        return Jwts.builder()
                .subject(String.valueOf(user.getId()))   // Sets "sub": "<user_id>"
                .claim("is_activated", isActivated)      // Sets "is_activated": 0 or 1
                .issuedAt(now)                           // Sets "iat"
                .expiration(expiration)                  // Sets "exp" (given minutes from now)
                .signWith(getSigningKey())               // Signs with HS256
                .compact();
    }

    /**
     * Generates the token that is put into the account activation link.
     * It has no "is_activated" claim, so the api-gateway rejects it when somebody tries to use it as an access token.
     * @minutes specifies when token expires, counting from now
     * */
    public String generateActivationToken(User user, int minutes) {
        return commandTokenBuilder(user, COMMAND_ACTIVATE, minutes).compact();
    }

    /**
     * Generates the token that is put into the password reset link.
     * Besides the expiry it carries a fingerprint of the current password hash, so the link stops working
     * as soon as the password changes: it can be used only once, and older reset links die with it.
     * @minutes specifies when token expires, counting from now
     * */
    public String generatePasswordResetToken(User user, int minutes) {
        return commandTokenBuilder(user, COMMAND_RESET_PASSWORD, minutes)
                .claim(CLAIM_PASSWORD_FINGERPRINT, passwordFingerprint(user.getPassword()))
                .compact();
    }

    /**
     * True when the reset token was issued for the password the user has now, i.e. the password was not changed since
     * */
    public boolean matchesCurrentPassword(Claims claims, User user) {
        Object fingerprint = claims.get(CLAIM_PASSWORD_FINGERPRINT);
        return fingerprint instanceof String && fingerprint.equals(passwordFingerprint(user.getPassword()));
    }

    //sub = user id, command = what the link is allowed to do; no "is_activated" claim, so the gateway never accepts it
    private JwtBuilder commandTokenBuilder(User user, String command, int minutes) {
        long nowMillis = System.currentTimeMillis();
        Date now = new Date(nowMillis);
        Date expiration = new Date(nowMillis + minutes * ONE_MINUTE_IN_MS);

        return Jwts.builder()
                .subject(String.valueOf(user.getId()))     // Sets "sub": "<user_id>"
                .claim(CLAIM_COMMAND, command)             // Sets "command": "<command>"
                .issuedAt(now)                             // Sets "iat"
                .expiration(expiration)                    // Sets "exp" (given minutes from now)
                .signWith(getSigningKey());                // Signs with HS256
    }

    //The JWT payload is only base64, anyone can read it, so it gets a SHA-256 of the bcrypt hash instead of the hash itself
    private String passwordFingerprint(String passwordHash) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(passwordHash.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (NoSuchAlgorithmException e) {
            //every Java runtime has SHA-256
            throw new IllegalStateException(e);
        }
    }

    /**
     * Verifies the signature and expiry of a token and returns its claims.
     * Throws ExpiredJwtException when the token has expired (its claims are still available through getClaims(),
     * because the signature is checked before the expiry), JwtException when the token is invalid in any other way
     * and IllegalArgumentException when the token is empty.
     * */
    public Claims parseToken(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /**
     * Returns the user id from the claims of a link token with the given command (COMMAND_ACTIVATE, COMMAND_RESET_PASSWORD),
     * or null when the claims have another command or no numeric "sub" (e.g. a normal access token)
     * */
    public Integer getCommandUserId(Claims claims, String command) {
        if (!command.equals(claims.get(CLAIM_COMMAND))) {
            return null;
        }

        try {
            return Integer.valueOf(claims.getSubject());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
    }
}
