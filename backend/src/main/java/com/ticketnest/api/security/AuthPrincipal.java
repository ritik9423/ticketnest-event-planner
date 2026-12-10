package com.ticketnest.api.security;

import com.ticketnest.api.entity.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class AuthPrincipal {
    private final String userId;
    private final String organizationId;
    private final String email;
    private final Role role;
}
