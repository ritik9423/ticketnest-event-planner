package com.ticketnest.api.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PublicRegistrationResponse {
    private String registrationCode;
    private String name;
    private String eventId;
    private String eventName;
    private String eventSlug;
    private String ticket;
    private String date;
    private String status;
}
