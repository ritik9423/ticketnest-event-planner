package com.ticketnest.api.dto.response;

import java.util.Map;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ParticipantResponse {
    private String id;
    private String registrationCode;
    private String name;
    private String email;
    private String phone;
    private String eventId;
    private String eventName;
    private String ticket;
    private String ticketId;
    private String date;
    private String status;
    private Map<String, String> answers;
}
