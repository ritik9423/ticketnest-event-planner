package com.ticketnest.api.dto.request;

import jakarta.validation.constraints.NotBlank;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.Data;

@Data
public class PublicRegisterRequest {
    @NotBlank(message = "Choose a ticket category.")
    private String ticketId;

    private String name;
    private String email;
    private String phone;
    private Map<String, String> answers = new LinkedHashMap<>();
}
