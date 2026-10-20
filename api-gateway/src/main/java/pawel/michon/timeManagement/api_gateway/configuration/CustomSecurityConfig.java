package pawel.michon.timeManagement.api_gateway.configuration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

@Configuration
@EnableWebSecurity
public class CustomSecurityConfig {

    public static final String CLAIM_IS_ACTIVATED = "is_activated";

    // Authorities derived from the is_activated claim
    public static final String ACCOUNT_ACTIVE = "ACCOUNT_ACTIVE";
    public static final String ACCOUNT_INACTIVE = "ACCOUNT_INACTIVE";

    @Value("${app.secretKey}")
    private String secretKey;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                .authorizeHttpRequests(auth -> auth
                        // public routes - anyone
                        .requestMatchers("/error", "/validate").permitAll()
                        .requestMatchers("/core-service/test", "/core-service/login", "/core-service/register").permitAll()

                        // ONLY a valid JWT with is_activated = 0
                        //  - no token          -> 401 (anonymous has no authority)
                        //  - invalid token     -> 401 (rejected by BearerTokenAuthenticationFilter)
                        //  - is_activated = 1  -> 403
                        .requestMatchers("/core-service/activateAccount").hasAuthority(ACCOUNT_INACTIVE)

                        // everything else: valid JWT with is_activated = 1
                        //  - is_activated = 0  -> 403
                        .anyRequest().hasAuthority(ACCOUNT_ACTIVE)
                )
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()))
                )
                .addFilterAfter(new CustomFilter(), BearerTokenAuthenticationFilter.class);
        return http.build();
    }

    /**
     * Custom JwtDecoder: verifies the HS256 signature with our secret key and validates claims.
     */
    @Bean
    public JwtDecoder jwtDecoder() {
        SecretKey key = new SecretKeySpec(this.secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256");

        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();

        // sub must be present and not blank
        OAuth2TokenValidator<Jwt> requireSub = new JwtClaimValidator<String>(
                JwtClaimNames.SUB, sub -> sub != null && !sub.isBlank());

        // exp must be present (the default timestamp validator checks it isn't in the past)
        OAuth2TokenValidator<Jwt> requireExp = new JwtClaimValidator<Instant>(
                JwtClaimNames.EXP, Objects::nonNull);

        // is_activated must be present and be exactly 0 or 1 - otherwise the token is invalid (401)
        OAuth2TokenValidator<Jwt> requireIsActivated = new JwtClaimValidator<Object>(
                CLAIM_IS_ACTIVATED, CustomSecurityConfig::isValidActivationFlag);

        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefault(),   // exp/nbf vs. current time, 60s clock skew
                requireExp,
                requireSub,
                requireIsActivated
        ));

        return decoder;
    }

    /**
     * Turns the is_activated claim into a single authority:
     * 1 -> ACCOUNT_ACTIVE, 0 -> ACCOUNT_INACTIVE.
     * (The validator above already guarantees the claim is 0 or 1.)
     */
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            Object value = jwt.getClaim(CLAIM_IS_ACTIVATED);
            boolean activated = value instanceof Number n && n.longValue() == 1L;
            return List.<GrantedAuthority>of(
                    new SimpleGrantedAuthority(activated ? ACCOUNT_ACTIVE : ACCOUNT_INACTIVE));
        });
        return converter;
    }

    /**
     * Accepts only numeric 0 or 1 (Nimbus parses JSON integers as Long).
     */
    private static boolean isValidActivationFlag(Object value) {
        if (!(value instanceof Number n)) {
            return false;
        }
        double d = n.doubleValue();
        return d == 0d || d == 1d;
    }



}