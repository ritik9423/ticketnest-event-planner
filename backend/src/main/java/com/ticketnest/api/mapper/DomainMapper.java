package com.ticketnest.api.mapper;

import com.ticketnest.api.dto.common.PagedResponse;
import com.ticketnest.api.dto.response.AdminOrganizationResponse;
import com.ticketnest.api.dto.response.EventResponse;
import com.ticketnest.api.dto.response.LandingPageResponse;
import com.ticketnest.api.dto.response.OrganizationMemberResponse;
import com.ticketnest.api.dto.response.OrganizationSummaryResponse;
import com.ticketnest.api.dto.response.ParticipantResponse;
import com.ticketnest.api.dto.response.PublicRegistrationResponse;
import com.ticketnest.api.dto.response.TicketAvailabilityResponse;
import com.ticketnest.api.dto.response.TicketResponse;
import com.ticketnest.api.entity.Event;
import com.ticketnest.api.entity.Organization;
import com.ticketnest.api.entity.Registration;
import com.ticketnest.api.entity.TicketCategory;
import com.ticketnest.api.entity.UserAccount;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

public final class DomainMapper {

    private DomainMapper() {}

    public static OrganizationSummaryResponse toOrganizationSummary(Organization org) {
        if (org == null) {
            return null;
        }
        return OrganizationSummaryResponse.builder()
                .id(org.getId())
                .name(org.getName())
                .email(org.getEmail())
                .phone(org.getPhone())
                .description(org.getDescription())
                .logo(org.getLogo())
                .active(org.isActive())
                .build();
    }

    public static AdminOrganizationResponse toAdminOrganization(
            Organization org, long eventCount, long registrationCount) {
        return AdminOrganizationResponse.builder()
                .id(org.getId())
                .name(org.getName())
                .email(org.getEmail())
                .phone(org.getPhone())
                .description(org.getDescription())
                .logo(org.getLogo())
                .active(org.isActive())
                .eventCount(eventCount)
                .registrationCount(registrationCount)
                .createdAt(org.getCreatedAt() != null ? org.getCreatedAt().toString() : "")
                .build();
    }

    public static TicketResponse toTicketResponse(TicketCategory ticket) {
        return TicketResponse.builder()
                .id(ticket.getId())
                .name(ticket.getName())
                .description(ticket.getDescription())
                .capacity(ticket.getCapacity())
                .used(ticket.getUsed())
                .closed(ticket.isClosed())
                .start(ticket.getStartDate().toString())
                .end(ticket.getEndDate().toString())
                .build();
    }

    public static TicketAvailabilityResponse toTicketAvailability(TicketCategory ticket, LocalDate today) {
        int remaining = Math.max(0, ticket.getCapacity() - ticket.getUsed());
        boolean inWindow = !today.isBefore(ticket.getStartDate()) && !today.isAfter(ticket.getEndDate());
        boolean available = !ticket.isClosed() && remaining > 0 && inWindow;
        return TicketAvailabilityResponse.builder()
                .id(ticket.getId())
                .name(ticket.getName())
                .capacity(ticket.getCapacity())
                .used(ticket.getUsed())
                .remaining(remaining)
                .available(available)
                .closed(ticket.isClosed())
                .build();
    }

    public static EventResponse toEventResponse(Event event) {
        return toEventResponseBuilder(event)
                .organizationId(event.getOrganization().getId())
                .meeting(event.getMeeting())
                .build();
    }

    public static EventResponse toPublicEventResponse(Event event) {
        return toEventResponseBuilder(event)
                .organizationId(null)
                .meeting("")
                .build();
    }

    private static EventResponse.EventResponseBuilder toEventResponseBuilder(Event event) {
        List<TicketCategory> ticketList = event.getTickets() == null ? List.of() : event.getTickets();
        int totalRegistrations = ticketList.stream().mapToInt(TicketCategory::getUsed).sum();
        return EventResponse.builder()
                .id(event.getId())
                .name(event.getName())
                .description(event.getDescription())
                .category(event.getCategory())
                .date(event.getEventDate().toString())
                .time(event.getStartTime())
                .endTime(event.getEndTime())
                .venue(event.getVenue())
                .city(event.getCity())
                .address(event.getAddress())
                .online(event.isOnline())
                .organizer(event.getOrganizer())
                .email(event.getEmail())
                .phone(event.getPhone())
                .banner(event.getBanner())
                .logo(event.getLogo())
                .status(event.getStatus())
                .registrations(totalRegistrations)
                .slug(event.getSlug())
                .theme(event.getTheme())
                .template(event.getTemplate())
                .font(event.getFont())
                .radius(event.getRadius())
                .spacing(event.getSpacing())
                .background(event.getBackground())
                .text(event.getTextColor())
                .sections(event.getSectionsJson())
                .fields(event.getFieldsJson())
                .tickets(ticketList.stream().map(DomainMapper::toTicketResponse).toList());
    }

    public static LandingPageResponse toLandingPageResponse(Event event) {
        return LandingPageResponse.builder()
                .eventId(event.getId())
                .theme(event.getTheme())
                .template(event.getTemplate())
                .font(event.getFont())
                .radius(event.getRadius())
                .spacing(event.getSpacing())
                .background(event.getBackground())
                .text(event.getTextColor())
                .sections(event.getSectionsJson())
                .build();
    }

    public static ParticipantResponse toParticipantResponse(Registration reg) {
        return ParticipantResponse.builder()
                .id(reg.getId())
                .registrationCode(reg.getRegistrationCode())
                .name(reg.getName())
                .email(reg.getEmail())
                .phone(reg.getPhone())
                .eventId(reg.getEvent().getId())
                .eventName(reg.getEvent().getName())
                .ticket(reg.getTicketCategory().getName())
                .ticketId(reg.getTicketCategory().getId())
                .date(formatUtcDate(reg.getRegisteredAt()))
                .status(reg.getStatus())
                .answers(reg.getAnswersJson())
                .build();
    }

    public static PublicRegistrationResponse toPublicRegistrationResponse(Registration reg) {
        return PublicRegistrationResponse.builder()
                .registrationCode(reg.getRegistrationCode())
                .name(reg.getName())
                .eventId(reg.getEvent().getId())
                .eventName(reg.getEvent().getName())
                .eventSlug(reg.getEvent().getSlug())
                .ticket(reg.getTicketCategory().getName())
                .date(reg.getEvent().getEventDate().toString())
                .status(reg.getStatus())
                .build();
    }

    public static OrganizationMemberResponse toOrganizationMember(UserAccount user) {
        return OrganizationMemberResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole())
                .createdAt(user.getCreatedAt() != null ? user.getCreatedAt().toString() : "")
                .build();
    }

    public static <E, D> PagedResponse<D> toPagedResponse(Page<E> page, Function<E, D> mapper) {
        return PagedResponse.<D>builder()
                .content(page.getContent().stream().map(mapper).toList())
                .page(page.getNumber())
                .size(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }

    public static String formatUtcDate(Instant instant) {
        Instant target = instant != null ? instant : Instant.now();
        return LocalDate.ofInstant(target, ZoneOffset.UTC).toString();
    }
}
