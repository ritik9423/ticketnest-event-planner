package com.ticketnest.api.config;

import com.ticketnest.api.entity.UserAccount;
import com.ticketnest.api.entity.enums.Role;
import com.ticketnest.api.repository.UserAccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class AdminSeedRunner implements ApplicationRunner {

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed-admin.email:}")
    private String adminEmail;

    @Value("${app.seed-admin.password:}")
    private String adminPassword;

    @Value("${app.seed-admin.full-name:Platform Admin}")
    private String adminFullName;

    @Override
    public void run(ApplicationArguments args) {
        if (adminEmail.isBlank() || adminPassword.isBlank()) {
            return;
        }
        String normalized = adminEmail.trim().toLowerCase();
        if (userAccountRepository.existsByEmailIgnoreCase(normalized)) {
            return;
        }
        userAccountRepository.save(UserAccount.builder()
                .email(normalized)
                .fullName(adminFullName)
                .passwordHash(passwordEncoder.encode(adminPassword))
                .role(Role.PLATFORM_ADMIN)
                .build());
        log.info("Seeded initial PLATFORM_ADMIN account for {}", normalized);
    }
}
