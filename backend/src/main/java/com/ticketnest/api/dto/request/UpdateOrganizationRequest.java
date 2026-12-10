package com.ticketnest.api.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateOrganizationRequest {
    @NotBlank(message = "Organization name is required.")
    @Size(min = 2, max = 160, message = "Use at least two characters.")
    private String name;

    @NotBlank(message = "Email is required.")
    @Email(message = "Enter a valid email.")
    private String email;

    private String phone;
    private String description;
    private String logo;
}
