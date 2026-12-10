package com.ticketnest.api.security;

import com.ticketnest.api.entity.UserAccount;
import com.ticketnest.api.entity.enums.Role;
import com.ticketnest.api.repository.UserAccountRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserAccountRepository userAccountRepository;
    private final TokenBlacklistService tokenBlacklistService;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            try {
                if (!tokenBlacklistService.isRevoked(token)) {
                    AuthPrincipal principal = jwtService.parseToken(token);
                    UserAccount user = userAccountRepository.findWithOrganizationById(principal.getUserId()).orElse(null);
                    boolean validUser = user != null && user.getRole() == principal.getRole();
                    boolean validTenant = validUser && (principal.getRole() == Role.PLATFORM_ADMIN
                            || (user.getOrganization() != null
                                    && user.getOrganization().isActive()
                                    && user.getOrganization().getId().equals(principal.getOrganizationId())));
                    if (validTenant) {
                        var auth = new UsernamePasswordAuthenticationToken(
                                principal,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_" + principal.getRole().name())));
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    }
                }
            } catch (Exception ignored) {
                SecurityContextHolder.clearContext();
            }
        }
        filterChain.doFilter(request, response);
    }
}
