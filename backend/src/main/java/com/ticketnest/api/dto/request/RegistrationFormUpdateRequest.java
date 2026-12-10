package com.ticketnest.api.dto.request;

import com.ticketnest.api.dto.common.FieldDto;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import lombok.Data;

@Data
public class RegistrationFormUpdateRequest {
    @NotNull(message = "Form fields list is required.")
    private List<FieldDto> fields;
}
