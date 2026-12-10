package com.ticketnest.api.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TicketAvailabilityResponse {
    private String id;
    private String name;
    private int capacity;
    private int used;
    private int remaining;
    private boolean available;
    private boolean closed;
}
