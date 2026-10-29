package pawel.michon.timeManagement.core_service.util;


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



    @Value("${app.secretKey}")
    private String secretKey;

    private static final long ONE_MINUTE_IN_MS = 60_000L; // 60 * 1000

    /**
     * @minutes specifies when token expires, counting from now
     * */
    public String generateToken(User user,int minutes) {
        SecretKey key = Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));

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
                .signWith(key)                           // Signs with HS256
                .compact();
    }
}