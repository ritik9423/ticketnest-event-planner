package com.ticketnest.api.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateMemberRequest {
    @NotBlank(message = "Full name is required.")
    private String fullName;

    @NotBlank(message = "Email is required.")
    @Email(message = "Enter a valid email address.")
    private String email;

    @NotBlank(message = "Temporary password is required.")
    @Size(min = 8, message = "Password must be at least 8 characters.")
    private String password;

    private String role = "EVENT_STAFF";
}
