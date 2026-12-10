package com.ticketnest.api.service;

import com.ticketnest.api.dto.request.TicketRequest;
import com.ticketnest.api.dto.response.TicketAvailabilityResponse;
import com.ticketnest.api.dto.response.TicketResponse;
import com.ticketnest.api.entity.Event;
import com.ticketnest.api.entity.TicketCategory;
import com.ticketnest.api.exception.ApiException;
import com.ticketnest.api.mapper.DomainMapper;
import com.ticketnest.api.repository.RegistrationRepository;
import com.ticketnest.api.repository.TicketRepository;
import com.ticketnest.api.security.AuthPrincipal;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class TicketService {

    private final TicketRepository ticketRepository;
    private final RegistrationRepository registrationRepository;
    private final EventService eventService;

    @Transactional(readOnly = true)
    public List<TicketResponse> list(AuthPrincipal principal, String eventId) {
        eventService.requireOwnedEvent(principal, eventId);
        return ticketRepository.findByEventId(eventId).stream()
                .map(DomainMapper::toTicketResponse)
                .toList();
    }

    @Transactional
    public TicketResponse create(AuthPrincipal principal, String eventId, TicketRequest req) {
        Event event = eventService.requireOwnedEvent(principal, eventId);
        validateDates(req.getStart(), req.getEnd());

        String name = req.getName().trim();
        if (ticketRepository.existsByEventIdAndNameIgnoreCase(eventId, name)) {
            throw ApiException.conflict("A ticket category with that name already exists.");
        }

        TicketCategory ticket = TicketCategory.builder()
                .event(event)
                .name(name)
                .description(req.getDescription() == null ? "" : req.getDescription().trim())
                .capacity(req.getCapacity())
                .used(0)
                .closed(req.isClosed())
                .startDate(req.getStart())
                .endDate(req.getEnd())
                .build();

        return DomainMapper.toTicketResponse(ticketRepository.save(ticket));
    }

    @Transactional
    public TicketResponse update(
            AuthPrincipal principal, String eventId, String ticketId, TicketRequest req) {
        eventService.requireOwnedEvent(principal, eventId);
        TicketCategory ticket = ticketRepository.findByIdAndEventId(ticketId, eventId)
                .orElseThrow(() -> ApiException.notFound("Ticket category not found."));

        validateDates(req.getStart(), req.getEnd());
        if (req.getCapacity() < ticket.getUsed()) {
            throw ApiException.badRequest("Capacity cannot be below the number of already registered seats.");
        }

        String name = req.getName().trim();
        if (ticketRepository.existsByEventIdAndNameIgnoreCaseAndIdNot(eventId, name, ticketId)) {
            throw ApiException.conflict("A ticket category with that name already exists.");
        }

        ticket.setName(name);
        ticket.setDescription(req.getDescription() == null ? "" : req.getDescription().trim());
        ticket.setCapacity(req.getCapacity());
        ticket.setClosed(req.isClosed());
        ticket.setStartDate(req.getStart());
        ticket.setEndDate(req.getEnd());

        return DomainMapper.toTicketResponse(ticketRepository.save(ticket));
    }

    @Transactional
    public void delete(AuthPrincipal principal, String eventId, String ticketId) {
        eventService.requireOwnedEvent(principal, eventId);
        TicketCategory ticket = ticketRepository.findByIdAndEventId(ticketId, eventId)
                .orElseThrow(() -> ApiException.notFound("Ticket category not found."));

        if (registrationRepository.existsByTicketCategoryId(ticketId)) {
            throw ApiException.conflict("Cannot delete a ticket category that already has registrations.");
        }
        ticketRepository.delete(ticket);
    }

    @Transactional(readOnly = true)
    public List<TicketAvailabilityResponse> availability(AuthPrincipal principal, String eventId) {
        eventService.requireOwnedEvent(principal, eventId);
        LocalDate today = LocalDate.now();
        return ticketRepository.findByEventId(eventId).stream()
                .map(t -> DomainMapper.toTicketAvailability(t, today))
                .toList();
    }

    private static void validateDates(LocalDate start, LocalDate end) {
        if (end.isBefore(start)) {
            throw ApiException.badRequest("Registration end date must follow or match the start date.");
        }
    }
}
