package com.ticketnest.api.service;

import com.ticketnest.api.dto.request.LoginRequest;
import com.ticketnest.api.dto.request.ResetPasswordRequest;
import com.ticketnest.api.dto.response.AuthResponse;
import com.ticketnest.api.entity.Organization;
import com.ticketnest.api.entity.PasswordResetToken;
import com.ticketnest.api.entity.UserAccount;
import com.ticketnest.api.entity.enums.Role;
import com.ticketnest.api.exception.ApiException;
import com.ticketnest.api.mapper.DomainMapper;
import com.ticketnest.api.repository.OrganizationRepository;
import com.ticketnest.api.repository.PasswordResetTokenRepository;
import com.ticketnest.api.repository.UserAccountRepository;
import com.ticketnest.api.security.JwtService;
import com.ticketnest.api.websocket.NotificationSocketHandler;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final OrganizationRepository organizationRepository;
    private final UserAccountRepository userAccountRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final FileStorageService fileStorageService;
    private final MailService mailService;
    private final NotificationSocketHandler notificationSocketHandler;

    @Transactional
    public AuthResponse signup(
            String organizationName,
            String fullName,
            String email,
            String phone,
            String description,
            String password,
            MultipartFile logoFile) {
        if (organizationName == null || organizationName.trim().length() < 2) {
            throw ApiException.badRequest("Use at least two characters for organization name.");
        }
        if (password == null || password.length() < 8) {
            throw ApiException.badRequest("Password must be at least 8 characters.");
        }
        String normalizedEmail = email.trim().toLowerCase();
        if (userAccountRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw ApiException.conflict("An account with this email already exists.");
        }

        String logoPath = fileStorageService.storeImage(logoFile);
        Organization org = organizationRepository.save(Organization.builder()
                .name(organizationName.trim())
                .email(normalizedEmail)
                .phone(phone == null ? "" : phone.trim())
                .description(description == null ? "" : description.trim())
                .logo(logoPath)
                .active(true)
                .build());

        String ownerName = (fullName == null || fullName.isBlank()) ? org.getName() + " Admin" : fullName.trim();
        UserAccount user = userAccountRepository.save(UserAccount.builder()
                .organization(org)
                .fullName(ownerName)
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(password))
                .role(Role.ORG_ADMIN)
                .build());

        mailService.sendOrganizationWelcome(normalizedEmail, ownerName, org.getName());
        notificationSocketHandler.notifyAdmins(
                "ORG_CREATED",
                "New Organization Registered",
                org.getName() + " joined TicketNest.",
                null);

        return toAuthResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req, boolean adminLogin) {
        UserAccount user = userAccountRepository.findByEmailIgnoreCase(req.getEmail().trim())
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password."));

        if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password.");
        }

        if (adminLogin && user.getRole() != Role.PLATFORM_ADMIN) {
            throw ApiException.forbidden("Platform administrator credentials are required.");
        }
        if (!adminLogin && user.getRole() == Role.PLATFORM_ADMIN) {
            throw ApiException.forbidden("Use /admin/login for platform administrator sign-in.");
        }
        if (user.getOrganization() != null && !user.getOrganization().isActive()) {
            throw ApiException.forbidden("Your organization workspace is currently deactivated.");
        }

        return toAuthResponse(user);
    }

    @Transactional
    public void forgotPassword(String email) {
        userAccountRepository.findByEmailIgnoreCase(email.trim()).ifPresent(user -> {
            String rawToken = UUID.randomUUID().toString().replace("-", "");
            resetTokenRepository.save(PasswordResetToken.builder()
                    .user(user)
                    .tokenHash(sha256(rawToken))
                    .expiresAt(Instant.now().plus(30, ChronoUnit.MINUTES))
                    .used(false)
                    .build());
            mailService.sendPasswordReset(user.getEmail(), rawToken);
        });
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        PasswordResetToken resetToken = resetTokenRepository.findByTokenHashAndUsedFalse(sha256(req.getToken().trim()))
                .orElseThrow(() -> ApiException.badRequest("Invalid or expired password reset token."));

        if (resetToken.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("Password reset token has expired.");
        }

        UserAccount user = resetToken.getUser();
        user.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        userAccountRepository.save(user);

        resetToken.setUsed(true);
        resetTokenRepository.save(resetToken);
    }

    private AuthResponse toAuthResponse(UserAccount user) {
        return AuthResponse.builder()
                .accessToken(jwtService.generateToken(user))
                .tokenType("Bearer")
                .userId(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole())
                .organization(DomainMapper.toOrganizationSummary(user.getOrganization()))
                .build();
    }

    private static String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
