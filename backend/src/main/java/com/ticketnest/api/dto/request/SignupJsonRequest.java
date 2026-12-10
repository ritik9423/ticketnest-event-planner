package com.ticketnest.api.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class SignupJsonRequest {
    @NotBlank(message = "Organization name is required.")
    @Size(min = 2, max = 160, message = "Use at least two characters for organization name.")
    private String organizationName;

    private String fullName;

    @NotBlank(message = "Email is required.")
    @Email(message = "Enter a valid email address.")
    private String email;

    private String phone;
    private String description;

    @NotBlank(message = "Password is required.")
    @Size(min = 8, message = "Password must be at least 8 characters.")
    private String password;
}
