package pawel.michon.timeManagement.api_gateway.configuration;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.List;

/**
 * Always removes any client-supplied x-user-id header, and re-adds it only
 * from the subject of a verified JWT. Unauthenticated requests (e.g. to
 * public routes like /login) are forwarded WITHOUT the header.
 */
public class CustomFilter extends OncePerRequestFilter {

    static final String USER_ID_HEADER = "x-user-id";

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        String userId = null;
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken jwtAuth && auth.isAuthenticated()) {
            userId = jwtAuth.getToken().getSubject(); // validator guarantees non-blank
        }

        // Wrap EVERY request, so a spoofed header can never pass through.
        filterChain.doFilter(new TrustedHeaderRequestWrapper(request, userId), response);
    }

    private static final class TrustedHeaderRequestWrapper extends HttpServletRequestWrapper {

        /** Verified user id, or null to strip the header entirely. */
        private final String userId;

        TrustedHeaderRequestWrapper(HttpServletRequest request, String userId) {
            super(request);
            this.userId = userId;
        }

        // equalsIgnoreCase is locale-independent (unlike toLowerCase() without a Locale)
        private static boolean isUserIdHeader(String name) {
            return name != null && USER_ID_HEADER.equalsIgnoreCase(name);
        }

        @Override
        public String getHeader(String name) {
            return isUserIdHeader(name) ? userId : super.getHeader(name);
        }

        @Override
        public Enumeration<String> getHeaders(String name) {
            if (isUserIdHeader(name)) {
                return userId == null
                        ? Collections.emptyEnumeration()
                        : Collections.enumeration(List.of(userId));
            }
            return super.getHeaders(name);
        }

        @Override
        public Enumeration<String> getHeaderNames() {
            List<String> names = new ArrayList<>();
            Enumeration<String> original = super.getHeaderNames();
            while (original.hasMoreElements()) {
                String name = original.nextElement();
                if (!isUserIdHeader(name)) {
                    names.add(name);
                }
            }
            if (userId != null) {
                names.add(USER_ID_HEADER);
            }
            return Collections.enumeration(names);
        }
    }
}