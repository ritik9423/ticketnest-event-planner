package com.ticketnest.api.controller;

import com.ticketnest.api.dto.request.ForgotPasswordRequest;
import com.ticketnest.api.dto.request.LoginRequest;
import com.ticketnest.api.dto.request.ResetPasswordRequest;
import com.ticketnest.api.dto.request.SignupJsonRequest;
import com.ticketnest.api.dto.response.AuthResponse;
import com.ticketnest.api.security.JwtService;
import com.ticketnest.api.security.TokenBlacklistService;
import com.ticketnest.api.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Organization signup, login, admin login, and password recovery")
public class AuthController {

    private final AuthService authService;
    private final JwtService jwtService;
    private final TokenBlacklistService tokenBlacklistService;

    @Operation(summary = "Organization login (returns Bearer JWT)")
    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req, false);
    }

    @Operation(summary = "Platform admin login (returns PLATFORM_ADMIN Bearer JWT)")
    @PostMapping("/admin/auth/login")
    public AuthResponse adminLogin(@Valid @RequestBody LoginRequest req) {
        return authService.login(req, true);
    }

    @Operation(summary = "Organization signup (multipart/form-data matching frontend FormData)")
    @PostMapping(value = "/auth/signup", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse signupMultipart(
            @RequestParam(value = "name", required = false) String name,
            @RequestParam(value = "organizationName", required = false) String organizationName,
            @RequestParam(value = "fullName", required = false) String fullName,
            @RequestParam("email") String email,
            @RequestParam(value = "phone", required = false) String phone,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam("password") String password,
            @RequestPart(value = "logo", required = false) MultipartFile logo) {
        String orgName = (organizationName != null && !organizationName.isBlank()) ? organizationName : name;
        return authService.signup(orgName, fullName, email, phone, description, password, logo);
    }

    @Operation(summary = "Organization signup (JSON payload)")
    @PostMapping(value = "/auth/signup", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse signupJson(@Valid @RequestBody SignupJsonRequest req) {
        return authService.signup(
                req.getOrganizationName(),
                req.getFullName(),
                req.getEmail(),
                req.getPhone(),
                req.getDescription(),
                req.getPassword(),
                null);
    }

    @Operation(summary = "Request password reset token email")
    @PostMapping("/auth/forgot-password")
    public Map<String, String> forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        authService.forgotPassword(req.getEmail());
        return Map.of("message", "If that email exists, password reset instructions have been sent.");
    }

    @Operation(summary = "Complete password reset with token")
    @PostMapping("/auth/reset-password")
    public Map<String, String> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req);
        return Map.of("message", "Password updated successfully.");
    }

    @Operation(summary = "Sign out current session and revoke Bearer token")
    @PostMapping("/auth/logout")
    public Map<String, String> logout(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            try {
                tokenBlacklistService.revoke(token, jwtService.extractExpiration(token));
            } catch (Exception ignored) {
                // Invalid or expired tokens are already unusable
            }
        }
        return Map.of("message", "Signed out successfully.");
    }
}
