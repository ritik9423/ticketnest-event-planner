package com.ticketnest.api.controller;

import com.ticketnest.api.dto.common.PagedResponse;
import com.ticketnest.api.dto.request.UpdateRegistrationStatusRequest;
import com.ticketnest.api.dto.response.ParticipantResponse;
import com.ticketnest.api.security.AuthPrincipal;
import com.ticketnest.api.service.RegistrationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF')")
@Tag(name = "Participants & Registrations", description = "Organizer participant list, QR check-in, status updates, and CSV exports")
public class RegistrationController {

    private final RegistrationService registrationService;

    @Operation(summary = "List participants for an event")
    @GetMapping("/events/{id}/participants")
    public List<ParticipantResponse> listByEvent(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId,
            @RequestParam(value = "q", required = false) String q,
            @RequestParam(value = "ticket", required = false) String ticket,
            @RequestParam(value = "status", required = false) String status) {
        return registrationService.listEventParticipants(principal, eventId, q, ticket, status);
    }

    @Operation(summary = "List paginated participants for an event")
    @GetMapping("/events/{id}/participants/paged")
    public PagedResponse<ParticipantResponse> listByEventPaged(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return registrationService.listEventParticipantsPaged(principal, eventId, page, size);
    }

    @Operation(summary = "List all participants across the current organization")
    @GetMapping("/registrations")
    public List<ParticipantResponse> listForOrganization(
            @AuthenticationPrincipal AuthPrincipal principal,
            @RequestParam(value = "q", required = false) String q,
            @RequestParam(value = "ticket", required = false) String ticket,
            @RequestParam(value = "status", required = false) String status) {
        return registrationService.listOrgParticipants(principal, q, ticket, status);
    }

    @Operation(summary = "List paginated participants across the current organization")
    @GetMapping("/registrations/paged")
    public PagedResponse<ParticipantResponse> listForOrganizationPaged(
            @AuthenticationPrincipal AuthPrincipal principal,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return registrationService.listOrgParticipantsPaged(principal, page, size);
    }

    @Operation(summary = "Check in an attendee by QR registration code")
    @PostMapping("/events/{id}/check-in/{registrationCode}")
    public ParticipantResponse checkInByCode(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId,
            @PathVariable("registrationCode") String registrationCode) {
        return registrationService.checkInByCode(principal, eventId, registrationCode);
    }

    @Operation(summary = "Update a participant's registration status")
    @PutMapping("/events/{id}/participants/{registrationId}/status")
    public ParticipantResponse updateStatusPut(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId,
            @PathVariable("registrationId") String registrationId,
            @Valid @RequestBody UpdateRegistrationStatusRequest req) {
        return registrationService.updateStatus(principal, eventId, registrationId, req.getStatus());
    }

    @Operation(summary = "Update a participant's registration status (PATCH)")
    @PatchMapping("/events/{id}/participants/{registrationId}/status")
    public ParticipantResponse updateStatusPatch(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId,
            @PathVariable("registrationId") String registrationId,
            @Valid @RequestBody UpdateRegistrationStatusRequest req) {
        return registrationService.updateStatus(principal, eventId, registrationId, req.getStatus());
    }

    @Operation(summary = "Export participants CSV for a single event")
    @GetMapping("/events/{id}/participants/export")
    public ResponseEntity<byte[]> exportEventCsv(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId) {
        byte[] csv = registrationService.exportEventParticipantsCsv(principal, eventId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"event-participants.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=utf-8"))
                .body(csv);
    }

    @Operation(summary = "Export participants CSV across all organization events")
    @GetMapping("/registrations/export")
    public ResponseEntity<byte[]> exportAllCsv(@AuthenticationPrincipal AuthPrincipal principal) {
        byte[] csv = registrationService.exportAllParticipantsCsv(principal);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ticketnest-participants.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=utf-8"))
                .body(csv);
    }
}
