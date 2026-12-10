package com.ticketnest.api.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class OrganizationStatusRequest {
    @NotNull(message = "Active status is required.")
    private Boolean active;
}
