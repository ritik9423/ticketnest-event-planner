package com.ticketnest.api.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import lombok.Data;

@Data
public class TicketRequest {
    @NotBlank(message = "Ticket name is required.")
    private String name;

    private String description = "";

    @Min(value = 1, message = "Capacity must be at least 1.")
    private int capacity;

    private boolean closed;

    @NotNull(message = "Registration start date is required.")
    private LocalDate start;

    @NotNull(message = "Registration end date is required.")
    private LocalDate end;
}
