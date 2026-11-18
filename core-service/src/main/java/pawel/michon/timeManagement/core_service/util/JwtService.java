package pawel.michon.timeManagement.core_service.util;


import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import pawel.michon.timeManagement.core_service.entity.User;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    public static final String CLAIM_COMMAND = "command";
    public static final String COMMAND_ACTIVATE = "activate";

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
        long nowMillis = System.currentTimeMillis();
        Date now = new Date(nowMillis);
        Date expiration = new Date(nowMillis + minutes * ONE_MINUTE_IN_MS);

        return Jwts.builder()
                .subject(String.valueOf(user.getId()))     // Sets "sub": "<user_id>"
                .claim(CLAIM_COMMAND, COMMAND_ACTIVATE)    // Sets "command": "activate"
                .issuedAt(now)                             // Sets "iat"
                .expiration(expiration)                    // Sets "exp" (given minutes from now)
                .signWith(getSigningKey())                 // Signs with HS256
                .compact();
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
     * Returns the user id from the claims of an activation token,
     * or null when the claims don't contain "command": "activate" or a numeric "sub" (e.g. a normal access token)
     * */
    public Integer getActivationUserId(Claims claims) {
        Object command = claims.get(CLAIM_COMMAND);
        if (!COMMAND_ACTIVATE.equals(command)) {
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
