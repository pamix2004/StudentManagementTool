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
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

@Configuration
@EnableWebSecurity
public class CustomSecurityConfig {

    public static final String CLAIM_IS_ACTIVATED = "is_activated";

    public static final String ACCOUNT_ACTIVE = "ACCOUNT_ACTIVE";
    public static final String ACCOUNT_INACTIVE = "ACCOUNT_INACTIVE";

    // Define all public endpoints in one place
    private static final RequestMatcher PUBLIC_URLS = new OrRequestMatcher(
            PathPatternRequestMatcher.withDefaults().matcher("/error"),
            PathPatternRequestMatcher.withDefaults().matcher("/validate"),
            PathPatternRequestMatcher.withDefaults().matcher("/logout"),
            PathPatternRequestMatcher.withDefaults().matcher("/core-service/logout"),
            PathPatternRequestMatcher.withDefaults().matcher("/core-service/login"),
            PathPatternRequestMatcher.withDefaults().matcher("/core-service/register"),
            // Public because the activation link can be opened without being logged in, core-service checks the token in the query
            PathPatternRequestMatcher.withDefaults().matcher("/core-service/activateAccount"),
            // Public because a user who forgot the password, or whose account is not activated yet, has no token
            PathPatternRequestMatcher.withDefaults().matcher("/core-service/forgotPassword"),
            PathPatternRequestMatcher.withDefaults().matcher("/core-service/resetPassword"),
            // Public because the access token is usually already expired here, the refresh token in the body is checked by core-service
            PathPatternRequestMatcher.withDefaults().matcher("/core-service/refreshJwtToken")
    );

    @Value("${app.secretKey}")
    private String secretKey;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                // 1. Disable built-in Spring Security logout so it doesn't hijack POST /logout
                .logout(logout -> logout.disable())
                .authorizeHttpRequests(auth -> auth
                        // 2. Allow anyone to access public routes (including /logout)
                        .requestMatchers(PUBLIC_URLS).permitAll()
                        // core-service issues tokens only to activated accounts, the check stays as a second line of defense
                        .anyRequest().hasAuthority(ACCOUNT_ACTIVE)

                )
                .oauth2ResourceServer(oauth2 -> oauth2
                        // 3. Skip JWT parsing on public URLs so invalid/expired tokens don't trigger 401
                        .bearerTokenResolver(bearerTokenResolver())
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()))
                )
                .addFilterAfter(new CustomFilter(), BearerTokenAuthenticationFilter.class);
        return http.build();
    }

    /**
     * Skips extracting the Bearer token on public routes.
     * Even if the client sends an expired or malformed JWT to /logout,
     * Spring will ignore the token and let the request through.
     */
    @Bean
    public BearerTokenResolver bearerTokenResolver() {
        DefaultBearerTokenResolver delegate = new DefaultBearerTokenResolver();
        return request -> {
            if (PUBLIC_URLS.matches(request)) {
                return null;
            }
            return delegate.resolve(request);
        };
    }

    @Bean
    public JwtDecoder jwtDecoder() {
        SecretKey key = new SecretKeySpec(this.secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256");

        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();

        OAuth2TokenValidator<Jwt> requireSub = new JwtClaimValidator<String>(
                JwtClaimNames.SUB, sub -> sub != null && !sub.isBlank());

        OAuth2TokenValidator<Jwt> requireExp = new JwtClaimValidator<Instant>(
                JwtClaimNames.EXP, Objects::nonNull);

        OAuth2TokenValidator<Jwt> requireIsActivated = new JwtClaimValidator<Object>(
                CLAIM_IS_ACTIVATED, CustomSecurityConfig::isValidActivationFlag);

        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefault(),
                requireExp,
                requireSub,
                requireIsActivated
        ));

        return decoder;
    }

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

    private static boolean isValidActivationFlag(Object value) {
        if (!(value instanceof Number n)) {
            return false;
        }
        double d = n.doubleValue();
        return d == 0d || d == 1d;
    }
}