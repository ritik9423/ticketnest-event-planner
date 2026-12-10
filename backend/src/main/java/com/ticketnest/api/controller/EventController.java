package com.ticketnest.api.controller;

import com.ticketnest.api.dto.common.PagedResponse;
import com.ticketnest.api.dto.request.EventRequest;
import com.ticketnest.api.dto.request.LandingPageUpdateRequest;
import com.ticketnest.api.dto.request.RegistrationFormUpdateRequest;
import com.ticketnest.api.dto.response.EventResponse;
import com.ticketnest.api.dto.response.LandingPageResponse;
import com.ticketnest.api.dto.response.RegistrationFormResponse;
import com.ticketnest.api.entity.enums.EventStatus;
import com.ticketnest.api.security.AuthPrincipal;
import com.ticketnest.api.service.EventService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/events")
@RequiredArgsConstructor
@Tag(name = "Events", description = "Event CRUD, lifecycle state transitions, landing page, and registration form")
public class EventController {

    private final EventService eventService;

    @Operation(summary = "List events for current organization")
    @PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF')")
    @GetMapping
    public List<EventResponse> list(
            @AuthenticationPrincipal AuthPrincipal principal,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "category", required = false) String category,
            @RequestParam(value = "q", required = false) String q) {
        return eventService.list(principal, status, category, q);
    }

    @Operation(summary = "List paginated events for current organization")
    @PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF')")
    @GetMapping("/paged")
    public PagedResponse<EventResponse> listPaged(
            @AuthenticationPrincipal AuthPrincipal principal,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return eventService.listPaged(principal, page, size);
    }

    @Operation(summary = "Get single event by ID")
    @PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF')")
    @GetMapping("/{id}")
    public EventResponse get(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String id) {
        return eventService.get(principal, id);
    }

    @Operation(summary = "Create a new event")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EventResponse create(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody EventRequest req) {
        return eventService.create(principal, req);
    }

    @Operation(summary = "Update an existing event")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @PutMapping("/{id}")
    public EventResponse update(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String id,
            @Valid @RequestBody EventRequest req) {
        return eventService.update(principal, id, req);
    }

    @Operation(summary = "Delete an event")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @DeleteMapping("/{id}")
    public Map<String, String> delete(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String id) {
        eventService.delete(principal, id);
        return Map.of("message", "Event deleted.");
    }

    @Operation(summary = "Publish an event")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @PostMapping("/{id}/publish")
    public EventResponse publish(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String id) {
        return eventService.updateStatus(principal, id, EventStatus.PUBLISHED);
    }

    @Operation(summary = "Unpublish an event")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @PostMapping("/{id}/unpublish")
    public EventResponse unpublish(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String id) {
        return eventService.updateStatus(principal, id, EventStatus.UNPUBLISHED);
    }

    @Operation(summary = "Close registrations for an event")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @PostMapping("/{id}/close-registration")
    public EventResponse closeRegistration(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String id) {
        return eventService.updateStatus(principal, id, EventStatus.REGISTRATION_CLOSED);
    }

    @Operation(summary = "Get landing page builder configuration for an event")
    @PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF')")
    @GetMapping("/{id}/landing-page")
    public LandingPageResponse getLandingPage(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String id) {
        return eventService.getLandingPage(principal, id);
    }

    @Operation(summary = "Save landing page builder configuration for an event")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @PutMapping("/{id}/landing-page")
    public LandingPageResponse saveLandingPage(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String id,
            @Valid @RequestBody LandingPageUpdateRequest req) {
        return eventService.saveLandingPage(principal, id, req);
    }

    @Operation(summary = "Get dynamic registration form fields for an event")
    @PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF')")
    @GetMapping("/{id}/registration-form")
    public RegistrationFormResponse getRegistrationForm(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String id) {
        return eventService.getRegistrationForm(principal, id);
    }

    @Operation(summary = "Save dynamic registration form fields for an event")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @PutMapping("/{id}/registration-form")
    public RegistrationFormResponse saveRegistrationForm(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String id,
            @Valid @RequestBody RegistrationFormUpdateRequest req) {
        return eventService.saveRegistrationForm(principal, id, req);
    }
}
