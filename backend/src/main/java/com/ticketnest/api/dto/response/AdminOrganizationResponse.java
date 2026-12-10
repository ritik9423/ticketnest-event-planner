package com.ticketnest.api.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminOrganizationResponse {
    private String id;
    private String name;
    private String email;
    private String phone;
    private String description;
    private String logo;
    private boolean active;
    private long eventCount;
    private long registrationCount;
    private String createdAt;
}
