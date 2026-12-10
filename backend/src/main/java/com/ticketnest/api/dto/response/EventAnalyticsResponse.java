package com.ticketnest.api.dto.response;

import com.ticketnest.api.dto.common.DailyPointDto;
import com.ticketnest.api.dto.common.TicketBreakdownDto;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EventAnalyticsResponse {
    private String eventId;
    private String eventName;
    private long totalRegistrations;
    private int totalCapacity;
    private int totalUsed;
    private int capacityUsedPercent;
    private long checkedInCount;
    private List<TicketBreakdownDto> ticketBreakdown;
    private List<DailyPointDto> registrationsOverTime;
}
