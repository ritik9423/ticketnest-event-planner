package com.ticketnest.api.dto.response;

import com.ticketnest.api.dto.common.FieldDto;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RegistrationFormResponse {
    private String eventId;
    private List<FieldDto> fields;
}
