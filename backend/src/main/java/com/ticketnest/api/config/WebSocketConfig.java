package com.ticketnest.api.config;

import com.ticketnest.api.entity.UserAccount;
import com.ticketnest.api.entity.enums.Role;
import com.ticketnest.api.repository.UserAccountRepository;
import com.ticketnest.api.security.AuthPrincipal;
import com.ticketnest.api.security.JwtService;
import com.ticketnest.api.security.TokenBlacklistService;
import com.ticketnest.api.websocket.NotificationSocketHandler;
import java.util.Arrays;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;
import org.springframework.web.socket.server.HandshakeInterceptor;

@Configuration
@EnableWebSocket
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketConfigurer {

    private final NotificationSocketHandler notificationSocketHandler;
    private final JwtService jwtService;
    private final TokenBlacklistService tokenBlacklistService;
    private final UserAccountRepository userAccountRepository;

    @Value("${app.cors.allowed-origins:http://localhost:3000,http://localhost:5173,http://localhost:8080}")
    private String allowedOrigins;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        String[] origins = Arrays.stream(allowedOrigins.split(",")).map(String::trim).toArray(String[]::new);
        registry.addHandler(notificationSocketHandler, "/ws/notifications")
                .addInterceptors(new JwtHandshakeInterceptor())
                .setAllowedOrigins(origins);
    }

    private final class JwtHandshakeInterceptor implements HandshakeInterceptor {

        @Override
        public boolean beforeHandshake(
                ServerHttpRequest request,
                ServerHttpResponse response,
                WebSocketHandler wsHandler,
                Map<String, Object> attributes) {
            String token = extractToken(request);
            if (token == null || token.isBlank() || tokenBlacklistService.isRevoked(token)) {
                response.setStatusCode(HttpStatus.UNAUTHORIZED);
                return false;
            }
            try {
                AuthPrincipal principal = jwtService.parseToken(token);
                UserAccount user = userAccountRepository.findWithOrganizationById(principal.getUserId()).orElse(null);
                boolean validUser = user != null && user.getRole() == principal.getRole();
                boolean validTenant = validUser && (principal.getRole() == Role.PLATFORM_ADMIN
                        || (user.getOrganization() != null
                                && user.getOrganization().isActive()
                                && user.getOrganization().getId().equals(principal.getOrganizationId())));
                if (!validTenant) {
                    response.setStatusCode(HttpStatus.UNAUTHORIZED);
                    return false;
                }
                attributes.put("authPrincipal", principal);
                return true;
            } catch (Exception ex) {
                response.setStatusCode(HttpStatus.UNAUTHORIZED);
                return false;
            }
        }

        @Override
        public void afterHandshake(
                ServerHttpRequest request,
                ServerHttpResponse response,
                WebSocketHandler wsHandler,
                Exception exception) {}

        private String extractToken(ServerHttpRequest request) {
            if (request instanceof ServletServerHttpRequest servletRequest) {
                String param = servletRequest.getServletRequest().getParameter("token");
                if (param != null && !param.isBlank()) {
                    return param.trim();
                }
            }
            String header = request.getHeaders().getFirst("Authorization");
            if (header != null && header.startsWith("Bearer ")) {
                return header.substring(7).trim();
            }
            return null;
        }
    }
}
