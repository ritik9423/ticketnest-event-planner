package com.ticketnest.api.dto.common;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationEventDto {
    private String id;
    private String type;
    private String title;
    private String message;
    private String eventId;
    private String registrationCode;
    private String createdAt;
}
