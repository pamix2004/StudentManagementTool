package pawel.michon.timeManagement.api_gateway.configuration;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.net.Authenticator;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;




public class CustomFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof Jwt) {
            Jwt jwt = (Jwt) authentication.getPrincipal();
            String subject = jwt.getSubject();

            // 1. Extract or generate your dynamic data
            String dynamicUserId = subject;

            // 2. Wrap the request
            MutableHeaderRequestWrapper wrappedRequest = new MutableHeaderRequestWrapper(request);

            // 3. Inject the header (this now safely overwrites any existing client header)
            wrappedRequest.putHeader("x-user-id", dynamicUserId);

            // 4. Pass the modified request down the chain
            filterChain.doFilter(wrappedRequest, response);

        }
        else{
            filterChain.doFilter(request, response);
        }


    }

    // --- Helper class required to modify headers securely ---
    private static class MutableHeaderRequestWrapper extends HttpServletRequestWrapper {
        private final Map<String, String> customHeaders = new HashMap<>();

        public MutableHeaderRequestWrapper(HttpServletRequest request) {
            super(request);
        }

        public void putHeader(String name, String value) {
            // Force lowercase to prevent case-sensitive bypasses (e.g., "X-User-Id")
            this.customHeaders.put(name.toLowerCase(), value);
        }

        @Override
        public String getHeader(String name) {
            String lowerCaseName = name.toLowerCase();
            if (customHeaders.containsKey(lowerCaseName)) {
                return customHeaders.get(lowerCaseName);
            }
            return super.getHeader(name);
        }

        @Override
        public Enumeration<String> getHeaders(String name) {
            String lowerCaseName = name.toLowerCase();
            if (customHeaders.containsKey(lowerCaseName)) {
                // Completely discard super.getHeaders() to hide the user's original input
                return Collections.enumeration(Collections.singletonList(customHeaders.get(lowerCaseName)));
            }
            return super.getHeaders(name);
        }

        @Override
        public Enumeration<String> getHeaderNames() {
            // Use a Set instead of a List to prevent duplicate header names in the final request
            Set<String> names = new HashSet<>();

            // Add original headers (normalized to lowercase for consistency)
            Enumeration<String> originalNames = super.getHeaderNames();
            while (originalNames.hasMoreElements()) {
                names.add(originalNames.nextElement().toLowerCase());
            }

            // Add our custom headers
            names.addAll(customHeaders.keySet());
            return Collections.enumeration(names);
        }
    }
}


