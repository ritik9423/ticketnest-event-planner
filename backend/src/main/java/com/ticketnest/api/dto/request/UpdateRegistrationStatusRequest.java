package com.ticketnest.api.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UpdateRegistrationStatusRequest {
    @NotBlank(message = "Status is required.")
    private String status;
}
