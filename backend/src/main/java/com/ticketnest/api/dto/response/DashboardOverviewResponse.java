package com.ticketnest.api.dto.response;

import com.ticketnest.api.dto.common.DailyPointDto;
import com.ticketnest.api.dto.common.PeriodComparisonDto;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardOverviewResponse {
    private int totalEvents;
    private int activeEvents;
    private long totalRegistrations;
    private int upcomingEvents;
    private long currentPeriodRegistrations;
    private long previousPeriodRegistrations;
    private int growthPercent;
    private EventResponse nextEvent;
    private List<ParticipantResponse> recentRegistrations;
    private List<DailyPointDto> registrationsOverTime;
    private List<PeriodComparisonDto> weeklyComparison;
    private List<EventResponse> events;
}
