package com.ticketnest.api.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TicketResponse {
    private String id;
    private String name;
    private String description;
    private int capacity;
    private int used;
    private boolean closed;
    private String start;
    private String end;
}
