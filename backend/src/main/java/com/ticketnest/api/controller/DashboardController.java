package com.ticketnest.api.controller;

import com.ticketnest.api.dto.response.DashboardOverviewResponse;
import com.ticketnest.api.dto.response.EventAnalyticsResponse;
import com.ticketnest.api.security.AuthPrincipal;
import com.ticketnest.api.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF')")
@Tag(name = "Dashboard & Analytics", description = "Organization overview metrics and event registration analytics")
public class DashboardController {

    private final DashboardService dashboardService;

    @Operation(summary = "Get organization dashboard overview")
    @GetMapping("/dashboard")
    public DashboardOverviewResponse overview(@AuthenticationPrincipal AuthPrincipal principal) {
        return dashboardService.overview(principal);
    }

    @Operation(summary = "Get analytics for a single event")
    @GetMapping("/events/{id}/analytics")
    public EventAnalyticsResponse analytics(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("id") String eventId) {
        return dashboardService.analytics(principal, eventId);
    }
}
