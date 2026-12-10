package com.ticketnest.api.controller;

import com.ticketnest.api.dto.common.PagedResponse;
import com.ticketnest.api.dto.request.OrganizationStatusRequest;
import com.ticketnest.api.dto.response.AdminDashboardResponse;
import com.ticketnest.api.dto.response.AdminOrganizationResponse;
import com.ticketnest.api.dto.response.EventResponse;
import com.ticketnest.api.dto.response.ParticipantResponse;
import com.ticketnest.api.service.AdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('PLATFORM_ADMIN')")
@Tag(name = "Platform Admin", description = "Platform-wide governance over organizations, events, and registrations")
public class AdminController {

    private final AdminService adminService;

    @Operation(summary = "Platform admin overview metrics")
    @GetMapping("/dashboard")
    public AdminDashboardResponse dashboard() {
        return adminService.dashboard();
    }

    @Operation(summary = "List all tenant organizations")
    @GetMapping("/organizations")
    public List<AdminOrganizationResponse> organizations() {
        return adminService.organizations();
    }

    @Operation(summary = "Activate or deactivate an organization workspace")
    @PutMapping("/organizations/{id}/status")
    public AdminOrganizationResponse setOrganizationStatus(
            @PathVariable("id") String id,
            @Valid @RequestBody OrganizationStatusRequest req) {
        return adminService.setOrganizationActive(id, req.getActive());
    }

    @Operation(summary = "List all events across all organizations")
    @GetMapping("/events")
    public List<EventResponse> events() {
        return adminService.events();
    }

    @Operation(summary = "List paginated events across all organizations")
    @GetMapping("/events/paged")
    public PagedResponse<EventResponse> eventsPaged(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return adminService.eventsPaged(page, size);
    }

    @Operation(summary = "List all registrations across all organizations")
    @GetMapping("/registrations")
    public List<ParticipantResponse> registrations() {
        return adminService.registrations();
    }

    @Operation(summary = "List paginated registrations across all organizations")
    @GetMapping("/registrations/paged")
    public PagedResponse<ParticipantResponse> registrationsPaged(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        return adminService.registrationsPaged(page, size);
    }

    @Operation(summary = "Take down (unpublish) an event")
    @PostMapping("/events/{id}/take-down")
    public EventResponse takeDown(@PathVariable("id") String id) {
        return adminService.takeDownEvent(id);
    }
}
