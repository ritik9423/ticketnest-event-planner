package com.ticketnest.api.service;

import com.ticketnest.api.dto.common.FieldDto;
import com.ticketnest.api.dto.common.PagedResponse;
import com.ticketnest.api.dto.request.PublicRegisterRequest;
import com.ticketnest.api.dto.response.EventResponse;
import com.ticketnest.api.dto.response.ParticipantResponse;
import com.ticketnest.api.dto.response.PublicRegistrationResponse;
import com.ticketnest.api.entity.Event;
import com.ticketnest.api.entity.Organization;
import com.ticketnest.api.entity.Registration;
import com.ticketnest.api.entity.TicketCategory;
import com.ticketnest.api.entity.enums.EventStatus;
import com.ticketnest.api.exception.ApiException;
import com.ticketnest.api.mapper.DomainMapper;
import com.ticketnest.api.repository.EventRepository;
import com.ticketnest.api.repository.RegistrationRepository;
import com.ticketnest.api.repository.TicketRepository;
import com.ticketnest.api.security.AuthPrincipal;
import com.ticketnest.api.util.CsvExportUtil;
import com.ticketnest.api.websocket.NotificationSocketHandler;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class RegistrationService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?[\\d\\s()-]{7,20}$");
    private static final Set<String> PUBLIC_VISIBLE_STATUSES = Set.of(
            EventStatus.PUBLISHED.getLabel(),
            EventStatus.REGISTRATION_CLOSED.getLabel());
    private static final Map<String, String> ALLOWED_PARTICIPANT_STATUSES = Map.of(
            "confirmed", "Confirmed",
            "checked in", "Checked In",
            "pending", "Pending",
            "cancelled", "Cancelled");

    private final RegistrationRepository registrationRepository;
    private final EventRepository eventRepository;
    private final TicketRepository ticketRepository;
    private final EventService eventService;
    private final OrganizationService organizationService;
    private final MailService mailService;
    private final FileStorageService fileStorageService;
    private final NotificationSocketHandler notificationSocketHandler;

    @Transactional(readOnly = true)
    public List<EventResponse> listPublicEvents(String q, String category) {
        String query = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return eventRepository.findByStatusAndOrganizationActiveTrueOrderByEventDateAsc(EventStatus.PUBLISHED.getLabel())
                .stream()
                .filter(e -> category == null || category.isBlank()
                        || "All".equalsIgnoreCase(category.trim())
                        || e.getCategory().equalsIgnoreCase(category.trim()))
                .filter(e -> query.isEmpty()
                        || e.getName().toLowerCase(Locale.ROOT).contains(query)
                        || e.getCity().toLowerCase(Locale.ROOT).contains(query)
                        || e.getVenue().toLowerCase(Locale.ROOT).contains(query))
                .map(DomainMapper::toPublicEventResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public EventResponse getPublicEventBySlug(String slug) {
        Event event = eventRepository.findBySlug(slug)
                .orElseThrow(() -> ApiException.notFound("Event not found."));
        if (!event.getOrganization().isActive() || !PUBLIC_VISIBLE_STATUSES.contains(event.getStatus())) {
            throw ApiException.notFound("This event is not currently available.");
        }
        return DomainMapper.toPublicEventResponse(event);
    }

    @Transactional
    public ParticipantResponse registerPublic(String slug, PublicRegisterRequest req) {
        Event event = eventRepository.findBySlug(slug)
                .orElseThrow(() -> ApiException.notFound("Event not found."));
        if (!event.getOrganization().isActive() || !EventStatus.PUBLISHED.getLabel().equals(event.getStatus())) {
            throw ApiException.badRequest("Registration is closed for this event.");
        }

        Map<String, String> answers = req.getAnswers() == null
                ? new LinkedHashMap<>()
                : new LinkedHashMap<>(req.getAnswers());

        String name = resolveAttendeeValue(req.getName(), answers, event.getFieldsJson(), "name", null);
        String email = resolveAttendeeValue(req.getEmail(), answers, event.getFieldsJson(), "email", "Email");
        String phone = resolveAttendeeValue(req.getPhone(), answers, event.getFieldsJson(), "phone", "Phone");

        validateDynamicFields(event.getFieldsJson(), answers, name, email, phone);

        if (name.isBlank()) {
            throw ApiException.badRequest("Full name is required.");
        }
        if (email.isBlank() || !EMAIL_PATTERN.matcher(email).matches()) {
            throw ApiException.badRequest("Enter a valid email address.");
        }
        String normalizedEmail = email.toLowerCase(Locale.ROOT);

        if (registrationRepository.existsByEventIdAndEmailIgnoreCase(event.getId(), normalizedEmail)) {
            throw ApiException.conflict("This email is already registered for this event.");
        }

        TicketCategory ticket = ticketRepository.findByIdAndEventId(req.getTicketId(), event.getId())
                .orElseThrow(() -> ApiException.notFound("Ticket category not found for this event."));

        LocalDate today = LocalDate.now();
        int updated = ticketRepository.reserveSeat(ticket.getId(), event.getId(), today);
        if (updated == 0) {
            if (ticket.isClosed()) {
                throw ApiException.conflict("This ticket category is closed.");
            }
            if (today.isBefore(ticket.getStartDate()) || today.isAfter(ticket.getEndDate())) {
                throw ApiException.conflict("Registration is outside this ticket's open date window.");
            }
            throw ApiException.conflict("This ticket category is sold out.");
        }

        String code = "TN-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase(Locale.ROOT);
        Registration saved = registrationRepository.saveAndFlush(Registration.builder()
                .registrationCode(code)
                .event(event)
                .ticketCategory(ticket)
                .name(name)
                .email(normalizedEmail)
                .phone(phone)
                .answersJson(answers)
                .status("Confirmed")
                .build());

        String locationSummary = event.isOnline()
                ? "Online Event"
                : (event.getVenue().isBlank()
                        ? event.getCity()
                        : event.getVenue() + (event.getCity().isBlank() ? "" : ", " + event.getCity()));
        mailService.sendRegistrationConfirmation(
                normalizedEmail,
                name,
                event.getName(),
                event.getSlug(),
                event.getEventDate().toString(),
                event.getStartTime() + " - " + event.getEndTime(),
                locationSummary.isBlank() ? "Venue TBA" : locationSummary,
                event.isOnline() ? event.getMeeting() : "",
                ticket.getName(),
                saved.getRegistrationCode());

        notificationSocketHandler.notifyOrganization(
                event.getOrganization().getId(),
                "REGISTRATION_CREATED",
                "New Ticket Booked",
                name + " booked " + ticket.getName() + " for " + event.getName(),
                event.getId(),
                saved.getRegistrationCode());
        notificationSocketHandler.notifyAdmins(
                "REGISTRATION_CREATED",
                "New Platform Registration",
                name + " registered for " + event.getName(),
                event.getId());

        return DomainMapper.toParticipantResponse(saved);
    }

    @Transactional
    public String storePublicAttachment(String slug, MultipartFile file) {
        Event event = eventRepository.findBySlug(slug)
                .orElseThrow(() -> ApiException.notFound("Event not found."));
        if (!event.getOrganization().isActive() || !EventStatus.PUBLISHED.getLabel().equals(event.getStatus())) {
            throw ApiException.badRequest("Registration is closed for this event.");
        }
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Please choose a file to upload.");
        }
        return fileStorageService.storeAttachment(file);
    }

    @Transactional(readOnly = true)
    public PublicRegistrationResponse getPublicRegistration(String code) {
        Registration reg = registrationRepository.findByRegistrationCode(code)
                .orElseThrow(() -> ApiException.notFound("Registration not found."));
        if (!reg.getEvent().getOrganization().isActive()) {
            throw ApiException.notFound("Registration not found.");
        }
        return DomainMapper.toPublicRegistrationResponse(reg);
    }

    @Transactional(readOnly = true)
    public List<ParticipantResponse> listEventParticipants(
            AuthPrincipal principal, String eventId, String q, String ticket, String status) {
        eventService.requireOwnedEvent(principal, eventId);
        return filterParticipants(registrationRepository.findByEventIdOrderByRegisteredAtDesc(eventId), q, ticket, status);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ParticipantResponse> listEventParticipantsPaged(
            AuthPrincipal principal, String eventId, int page, int size) {
        eventService.requireOwnedEvent(principal, eventId);
        Page<Registration> result = registrationRepository.findByEventIdOrderByRegisteredAtDesc(
                eventId, PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size))));
        return DomainMapper.toPagedResponse(result, DomainMapper::toParticipantResponse);
    }

    @Transactional(readOnly = true)
    public List<ParticipantResponse> listOrgParticipants(
            AuthPrincipal principal, String q, String ticket, String status) {
        Organization org = organizationService.requireOrg(principal);
        return filterParticipants(
                registrationRepository.findByEventOrganizationIdOrderByRegisteredAtDesc(org.getId()),
                q,
                ticket,
                status);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ParticipantResponse> listOrgParticipantsPaged(
            AuthPrincipal principal, int page, int size) {
        Organization org = organizationService.requireOrg(principal);
        Page<Registration> result = registrationRepository.findByEventOrganizationIdOrderByRegisteredAtDesc(
                org.getId(), PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size))));
        return DomainMapper.toPagedResponse(result, DomainMapper::toParticipantResponse);
    }

    @Transactional
    public ParticipantResponse checkInByCode(AuthPrincipal principal, String eventId, String registrationCode) {
        eventService.requireOwnedEvent(principal, eventId);
        Registration reg = registrationRepository.findByRegistrationCodeAndEventId(registrationCode.trim(), eventId)
                .orElseThrow(() -> ApiException.notFound("Registration code not found for this event."));
        if ("Cancelled".equalsIgnoreCase(reg.getStatus())) {
            throw ApiException.conflict("Cannot check in a cancelled registration.");
        }
        reg.setStatus("Checked In");
        Registration saved = registrationRepository.save(reg);
        notificationSocketHandler.notifyOrganization(
                saved.getEvent().getOrganization().getId(),
                "REGISTRATION_CHECKED_IN",
                "Attendee Checked In",
                saved.getName() + " checked in (" + saved.getRegistrationCode() + ")",
                eventId,
                saved.getRegistrationCode());
        return DomainMapper.toParticipantResponse(saved);
    }

    @Transactional
    public ParticipantResponse updateStatus(
            AuthPrincipal principal, String eventId, String registrationId, String rawStatus) {
        eventService.requireOwnedEvent(principal, eventId);
        Registration reg = registrationRepository.findByIdAndEventId(registrationId, eventId)
                .orElseThrow(() -> ApiException.notFound("Registration not found."));

        String nextStatus = ALLOWED_PARTICIPANT_STATUSES.get(rawStatus.trim().toLowerCase(Locale.ROOT));
        if (nextStatus == null) {
            throw ApiException.badRequest("Unsupported status. Use Confirmed, Checked In, Pending, or Cancelled.");
        }

        String currentStatus = reg.getStatus();
        boolean cancelledNow = false;
        if (!"Cancelled".equalsIgnoreCase(currentStatus) && "Cancelled".equalsIgnoreCase(nextStatus)) {
            ticketRepository.releaseSeat(reg.getTicketCategory().getId(), eventId);
            cancelledNow = true;
        } else if ("Cancelled".equalsIgnoreCase(currentStatus) && !"Cancelled".equalsIgnoreCase(nextStatus)) {
            int reserved = ticketRepository.reserveSeat(reg.getTicketCategory().getId(), eventId, LocalDate.now());
            if (reserved == 0) {
                throw ApiException.conflict("Cannot reactivate registration because the ticket category is unavailable or full.");
            }
        }

        reg.setStatus(nextStatus);
        Registration saved = registrationRepository.save(reg);
        if (cancelledNow) {
            mailService.sendRegistrationCancelled(
                    saved.getEmail(), saved.getName(), saved.getEvent().getName(), saved.getRegistrationCode());
        }
        notificationSocketHandler.notifyOrganization(
                saved.getEvent().getOrganization().getId(),
                "REGISTRATION_UPDATED",
                "Registration Updated",
                saved.getName() + " status is now " + nextStatus,
                eventId,
                saved.getRegistrationCode());
        return DomainMapper.toParticipantResponse(saved);
    }

    @Transactional(readOnly = true)
    public byte[] exportEventParticipantsCsv(AuthPrincipal principal, String eventId) {
        eventService.requireOwnedEvent(principal, eventId);
        return buildCsv(registrationRepository.findByEventIdOrderByRegisteredAtDesc(eventId));
    }

    @Transactional(readOnly = true)
    public byte[] exportAllParticipantsCsv(AuthPrincipal principal) {
        Organization org = organizationService.requireOrg(principal);
        return buildCsv(registrationRepository.findByEventOrganizationIdOrderByRegisteredAtDesc(org.getId()));
    }

    private byte[] buildCsv(List<Registration> regs) {
        List<String[]> rows = new ArrayList<>();
        rows.add(new String[] { "Registration ID", "Name", "Email", "Phone", "Event", "Ticket", "Date", "Status" });
        for (Registration r : regs) {
            rows.add(new String[] {
                    r.getRegistrationCode(),
                    r.getName(),
                    r.getEmail(),
                    r.getPhone(),
                    r.getEvent().getName(),
                    r.getTicketCategory().getName(),
                    DomainMapper.formatUtcDate(r.getRegisteredAt()),
                    r.getStatus()
            });
        }
        return CsvExportUtil.toCsv(rows);
    }

    private List<ParticipantResponse> filterParticipants(
            List<Registration> list, String q, String ticket, String status) {
        String query = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return list.stream()
                .filter(r -> query.isEmpty()
                        || r.getName().toLowerCase(Locale.ROOT).contains(query)
                        || r.getEmail().toLowerCase(Locale.ROOT).contains(query)
                        || r.getPhone().toLowerCase(Locale.ROOT).contains(query)
                        || r.getRegistrationCode().toLowerCase(Locale.ROOT).contains(query))
                .filter(r -> ticket == null || ticket.isBlank()
                        || r.getTicketCategory().getName().equalsIgnoreCase(ticket.trim()))
                .filter(r -> status == null || status.isBlank()
                        || r.getStatus().equalsIgnoreCase(status.trim()))
                .map(DomainMapper::toParticipantResponse)
                .toList();
    }

    private void validateDynamicFields(
            List<FieldDto> fields,
            Map<String, String> answers,
            String resolvedName,
            String resolvedEmail,
            String resolvedPhone) {
        if (fields == null) {
            return;
        }
        for (FieldDto field : fields) {
            String raw = answers.get(field.getId());
            if (raw == null || raw.isBlank()) {
                if ("name".equalsIgnoreCase(field.getId())) {
                    raw = resolvedName;
                } else if ("email".equalsIgnoreCase(field.getId()) || "Email".equalsIgnoreCase(field.getType())) {
                    raw = resolvedEmail;
                } else if ("phone".equalsIgnoreCase(field.getId()) || "Phone".equalsIgnoreCase(field.getType())) {
                    raw = resolvedPhone;
                }
            }
            String value = raw == null ? "" : raw.trim();
            String label = (field.getLabel() == null || field.getLabel().isBlank()) ? field.getId() : field.getLabel();

            if (field.isRequired() && value.isEmpty()) {
                throw ApiException.badRequest(label + " is required.");
            }
            if (value.isEmpty()) {
                continue;
            }
            String type = field.getType() == null ? "" : field.getType();
            if ("Email".equalsIgnoreCase(type) && !EMAIL_PATTERN.matcher(value).matches()) {
                throw ApiException.badRequest("Enter a valid email address.");
            }
            if ("Phone".equalsIgnoreCase(type) && !PHONE_PATTERN.matcher(value).matches()) {
                throw ApiException.badRequest("Enter a valid phone number.");
            }
            if ("Number".equalsIgnoreCase(type)) {
                try {
                    Double.parseDouble(value);
                } catch (NumberFormatException ex) {
                    throw ApiException.badRequest("Enter a valid number for " + label + ".");
                }
            }
            if (field.getMin() > 0 && value.length() < field.getMin()) {
                throw ApiException.badRequest(label + " must be at least " + field.getMin() + " characters.");
            }
            if (field.getMax() > 0 && value.length() > field.getMax()) {
                throw ApiException.badRequest(label + " must be at most " + field.getMax() + " characters.");
            }
        }
    }

    private String resolveAttendeeValue(
            String direct,
            Map<String, String> answers,
            List<FieldDto> fields,
            String key,
            String fieldType) {
        if (direct != null && !direct.isBlank()) {
            return direct.trim();
        }
        String fromKey = answers.get(key);
        if (fromKey != null && !fromKey.isBlank()) {
            return fromKey.trim();
        }
        if (fields != null) {
            for (FieldDto f : fields) {
                boolean matchesType = fieldType != null && fieldType.equalsIgnoreCase(f.getType());
                boolean matchesLabel = f.getLabel() != null && f.getLabel().toLowerCase(Locale.ROOT).contains(key);
                if (matchesType || key.equalsIgnoreCase(f.getId()) || matchesLabel) {
                    String val = answers.get(f.getId());
                    if (val != null && !val.isBlank()) {
                        return val.trim();
                    }
                }
            }
        }
        return "";
    }
}
