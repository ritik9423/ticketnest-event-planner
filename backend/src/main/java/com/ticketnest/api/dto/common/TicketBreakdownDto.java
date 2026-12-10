package com.ticketnest.api.dto.common;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TicketBreakdownDto {
    private String ticketId;
    private String name;
    private int capacity;
    private int used;
    private int remaining;
    private boolean closed;
}
