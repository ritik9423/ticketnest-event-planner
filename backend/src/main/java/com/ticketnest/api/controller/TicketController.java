package com.ticketnest.api.controller;

import com.ticketnest.api.dto.request.TicketRequest;
import com.ticketnest.api.dto.response.TicketAvailabilityResponse;
import com.ticketnest.api.dto.response.TicketResponse;
import com.ticketnest.api.security.AuthPrincipal;
import com.ticketnest.api.service.TicketService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/events/{id}")
@RequiredArgsConstructor
@Tag(name = "Tickets", description = "Free ticket category management and seat availability")
public class TicketController {

    private final TicketService ticketService;

    @Operation(summary = "List ticket categories for an event")
    @PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF')")
    @GetMapping("/tickets")
    public List<TicketResponse> list(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId) {
        return ticketService.list(principal, eventId);
    }

    @Operation(summary = "Create a free ticket category for an event")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @PostMapping("/tickets")
    @ResponseStatus(HttpStatus.CREATED)
    public TicketResponse create(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId,
            @Valid @RequestBody TicketRequest req) {
        return ticketService.create(principal, eventId, req);
    }

    @Operation(summary = "Update a ticket category")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @PutMapping("/tickets/{ticketId}")
    public TicketResponse update(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId,
            @PathVariable("ticketId") String ticketId,
            @Valid @RequestBody TicketRequest req) {
        return ticketService.update(principal, eventId, ticketId, req);
    }

    @Operation(summary = "Delete an unused ticket category")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @DeleteMapping("/tickets/{ticketId}")
    public Map<String, String> delete(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId,
            @PathVariable("ticketId") String ticketId) {
        ticketService.delete(principal, eventId, ticketId);
        return Map.of("message", "Ticket category deleted.");
    }

    @Operation(summary = "Get seat availability for an event's tickets")
    @PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF')")
    @GetMapping("/availability")
    public List<TicketAvailabilityResponse> availability(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId) {
        return ticketService.availability(principal, eventId);
    }
}
