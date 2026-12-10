package com.ticketnest.api.service;

import com.ticketnest.api.dto.common.DailyPointDto;
import com.ticketnest.api.dto.common.PeriodComparisonDto;
import com.ticketnest.api.dto.common.TicketBreakdownDto;
import com.ticketnest.api.dto.response.DashboardOverviewResponse;
import com.ticketnest.api.dto.response.EventAnalyticsResponse;
import com.ticketnest.api.entity.Event;
import com.ticketnest.api.entity.Organization;
import com.ticketnest.api.entity.Registration;
import com.ticketnest.api.entity.TicketCategory;
import com.ticketnest.api.entity.enums.EventStatus;
import com.ticketnest.api.mapper.DomainMapper;
import com.ticketnest.api.repository.EventRepository;
import com.ticketnest.api.repository.RegistrationRepository;
import com.ticketnest.api.security.AuthPrincipal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final EventRepository eventRepository;
    private final RegistrationRepository registrationRepository;
    private final OrganizationService organizationService;
    private final EventService eventService;

    @Transactional(readOnly = true)
    public DashboardOverviewResponse overview(AuthPrincipal principal) {
        Organization org = organizationService.requireOrg(principal);
        List<Event> events = eventRepository.findByOrganizationIdOrderByEventDateAsc(org.getId());
        List<Registration> registrations = registrationRepository.findByEventOrganizationIdOrderByRegisteredAtDesc(org.getId());

        LocalDate today = LocalDate.now();
        int activeCount = (int) events.stream()
                .filter(e -> EventStatus.PUBLISHED.getLabel().equals(e.getStatus()))
                .count();
        List<Event> upcoming = events.stream()
                .filter(e -> !e.getEventDate().isBefore(today)
                        && !EventStatus.CANCELLED.getLabel().equals(e.getStatus()))
                .toList();

        Event nextEvent = upcoming.isEmpty()
                ? (events.isEmpty() ? null : events.get(0))
                : upcoming.get(0);

        long totalRegs = registrations.stream()
                .filter(r -> !"Cancelled".equalsIgnoreCase(r.getStatus()))
                .count();

        LocalDate currentStart = today.minusDays(29);
        LocalDate prevStart = today.minusDays(59);
        long currentPeriod = 0;
        long prevPeriod = 0;
        Map<LocalDate, Long> dailyCounts = new TreeMap<>();
        for (Registration r : registrations) {
            if ("Cancelled".equalsIgnoreCase(r.getStatus())) {
                continue;
            }
            Instant ts = r.getRegisteredAt() != null ? r.getRegisteredAt() : Instant.now();
            LocalDate day = LocalDate.ofInstant(ts, ZoneOffset.UTC);
            dailyCounts.merge(day, 1L, Long::sum);
            if (!day.isBefore(currentStart)) {
                currentPeriod++;
            } else if (!day.isBefore(prevStart)) {
                prevPeriod++;
            }
        }
        int growthPct = prevPeriod > 0
                ? (int) Math.round(((currentPeriod - prevPeriod) * 100.0) / prevPeriod)
                : (currentPeriod > 0 ? 100 : 0);

        List<PeriodComparisonDto> weeklyComparison = new ArrayList<>();
        for (int offset = 6; offset >= 0; offset--) {
            LocalDate currentDay = today.minusDays(offset);
            LocalDate previousDay = currentDay.minusDays(7);
            String label = currentDay.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            weeklyComparison.add(new PeriodComparisonDto(
                    label,
                    dailyCounts.getOrDefault(currentDay, 0L),
                    dailyCounts.getOrDefault(previousDay, 0L)));
        }

        return DashboardOverviewResponse.builder()
                .totalEvents(events.size())
                .activeEvents(activeCount)
                .totalRegistrations(totalRegs)
                .upcomingEvents(upcoming.size())
                .currentPeriodRegistrations(currentPeriod)
                .previousPeriodRegistrations(prevPeriod)
                .growthPercent(growthPct)
                .nextEvent(nextEvent == null ? null : DomainMapper.toEventResponse(nextEvent))
                .recentRegistrations(registrations.stream()
                        .limit(5)
                        .map(DomainMapper::toParticipantResponse)
                        .toList())
                .registrationsOverTime(groupByDate(registrations))
                .weeklyComparison(weeklyComparison)
                .events(events.stream().map(DomainMapper::toEventResponse).toList())
                .build();
    }

    @Transactional(readOnly = true)
    public EventAnalyticsResponse analytics(AuthPrincipal principal, String eventId) {
        Event event = eventService.requireOwnedEvent(principal, eventId);
        List<Registration> registrations = registrationRepository.findByEventIdOrderByRegisteredAtDesc(event.getId());
        List<TicketCategory> tickets = event.getTickets() == null ? List.of() : event.getTickets();

        int totalCapacity = tickets.stream().mapToInt(TicketCategory::getCapacity).sum();
        int totalUsed = tickets.stream().mapToInt(TicketCategory::getUsed).sum();
        int fillPct = totalCapacity > 0 ? (int) Math.round((totalUsed * 100.0) / totalCapacity) : 0;

        long activeRegs = registrations.stream()
                .filter(r -> !"Cancelled".equalsIgnoreCase(r.getStatus()))
                .count();
        long checkedIn = registrations.stream()
                .filter(r -> "Checked In".equalsIgnoreCase(r.getStatus()))
                .count();

        List<TicketBreakdownDto> breakdown = tickets.stream()
                .map(t -> TicketBreakdownDto.builder()
                        .ticketId(t.getId())
                        .name(t.getName())
                        .capacity(t.getCapacity())
                        .used(t.getUsed())
                        .remaining(Math.max(0, t.getCapacity() - t.getUsed()))
                        .closed(t.isClosed())
                        .build())
                .toList();

        return EventAnalyticsResponse.builder()
                .eventId(event.getId())
                .eventName(event.getName())
                .totalRegistrations(activeRegs)
                .totalCapacity(totalCapacity)
                .totalUsed(totalUsed)
                .capacityUsedPercent(fillPct)
                .checkedInCount(checkedIn)
                .ticketBreakdown(breakdown)
                .registrationsOverTime(groupByDate(registrations))
                .build();
    }

    private static List<DailyPointDto> groupByDate(List<Registration> registrations) {
        Map<String, Long> counts = new TreeMap<>();
        for (Registration r : registrations) {
            if ("Cancelled".equalsIgnoreCase(r.getStatus())) {
                continue;
            }
            String day = DomainMapper.formatUtcDate(r.getRegisteredAt());
            counts.merge(day, 1L, Long::sum);
        }
        return counts.entrySet().stream()
                .map(e -> new DailyPointDto(e.getKey(), e.getValue()))
                .toList();
    }
}
