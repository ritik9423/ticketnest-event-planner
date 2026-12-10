package com.ticketnest.api.dto.response;

import com.ticketnest.api.entity.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrganizationMemberResponse {
    private String id;
    private String fullName;
    private String email;
    private Role role;
    private String createdAt;
}
