package com.ticketnest.api.dto.response;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminDashboardResponse {
    private long totalOrganizations;
    private long activeOrganizations;
    private long inactiveOrganizations;
    private long totalEvents;
    private long publishedEvents;
    private long totalRegistrations;
    private List<AdminOrganizationResponse> organizations;
    private List<EventResponse> events;
}
