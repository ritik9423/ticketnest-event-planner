package com.ticketnest.api.controller;

import com.ticketnest.api.dto.request.ChangePasswordRequest;
import com.ticketnest.api.dto.request.CreateMemberRequest;
import com.ticketnest.api.dto.request.UpdateOrganizationRequest;
import com.ticketnest.api.dto.response.OrganizationMemberResponse;
import com.ticketnest.api.dto.response.OrganizationSummaryResponse;
import com.ticketnest.api.security.AuthPrincipal;
import com.ticketnest.api.service.OrganizationService;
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
@RequestMapping("/organization")
@RequiredArgsConstructor
@Tag(name = "Organization", description = "Organization profile, team members, and password management")
public class OrganizationController {

    private final OrganizationService organizationService;

    @Operation(summary = "Get current organization details")
    @PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF')")
    @GetMapping
    public OrganizationSummaryResponse get(@AuthenticationPrincipal AuthPrincipal principal) {
        return organizationService.get(principal);
    }

    @Operation(summary = "Update current organization profile")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @PutMapping
    public OrganizationSummaryResponse update(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody UpdateOrganizationRequest req) {
        return organizationService.update(principal, req);
    }

    @Operation(summary = "Change current user password")
    @PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF')")
    @PutMapping("/password")
    public Map<String, String> changePassword(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest req) {
        organizationService.changePassword(principal, req);
        return Map.of("message", "Password updated.");
    }

    @Operation(summary = "List team members in the current organization")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @GetMapping("/members")
    public List<OrganizationMemberResponse> listMembers(@AuthenticationPrincipal AuthPrincipal principal) {
        return organizationService.listMembers(principal);
    }

    @Operation(summary = "Add an EVENT_STAFF or ORG_ADMIN member to the current organization")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @PostMapping("/members")
    @ResponseStatus(HttpStatus.CREATED)
    public OrganizationMemberResponse addMember(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody CreateMemberRequest req) {
        return organizationService.addMember(principal, req);
    }

    @Operation(summary = "Remove a team member from the current organization")
    @PreAuthorize("hasRole('ORG_ADMIN')")
    @DeleteMapping("/members/{memberId}")
    public Map<String, String> removeMember(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable("memberId") String memberId) {
        organizationService.removeMember(principal, memberId);
        return Map.of("message", "Team member removed.");
    }
}
