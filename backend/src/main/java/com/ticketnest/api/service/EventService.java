package com.ticketnest.api.service;

import com.ticketnest.api.dto.common.FieldDto;
import com.ticketnest.api.dto.common.PagedResponse;
import com.ticketnest.api.dto.common.SectionDto;
import com.ticketnest.api.dto.request.EventRequest;
import com.ticketnest.api.dto.request.LandingPageUpdateRequest;
import com.ticketnest.api.dto.request.RegistrationFormUpdateRequest;
import com.ticketnest.api.dto.response.EventResponse;
import com.ticketnest.api.dto.response.LandingPageResponse;
import com.ticketnest.api.dto.response.RegistrationFormResponse;
import com.ticketnest.api.entity.Event;
import com.ticketnest.api.entity.Organization;
import com.ticketnest.api.entity.Registration;
import com.ticketnest.api.entity.enums.EventStatus;
import com.ticketnest.api.exception.ApiException;
import com.ticketnest.api.mapper.DomainMapper;
import com.ticketnest.api.repository.EventRepository;
import com.ticketnest.api.repository.RegistrationRepository;
import com.ticketnest.api.security.AuthPrincipal;
import com.ticketnest.api.util.SlugUtil;
import com.ticketnest.api.websocket.NotificationSocketHandler;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class EventService {

    private final EventRepository eventRepository;
    private final RegistrationRepository registrationRepository;
    private final OrganizationService organizationService;
    private final MailService mailService;
    private final NotificationSocketHandler notificationSocketHandler;

    @Transactional(readOnly = true)
    public List<EventResponse> list(AuthPrincipal principal, String status, String category, String q) {
        Organization org = organizationService.requireOrg(principal);
        String query = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return eventRepository.findByOrganizationIdOrderByEventDateAsc(org.getId()).stream()
                .filter(e -> status == null || status.isBlank() || e.getStatus().equalsIgnoreCase(status.trim()))
                .filter(e -> category == null || category.isBlank() || e.getCategory().equalsIgnoreCase(category.trim()))
                .filter(e -> query.isEmpty()
                        || e.getName().toLowerCase(Locale.ROOT).contains(query)
                        || e.getCity().toLowerCase(Locale.ROOT).contains(query)
                        || e.getVenue().toLowerCase(Locale.ROOT).contains(query))
                .map(DomainMapper::toEventResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<EventResponse> listPaged(AuthPrincipal principal, int page, int size) {
        Organization org = organizationService.requireOrg(principal);
        Page<Event> result = eventRepository.findByOrganizationIdOrderByEventDateAsc(
                org.getId(), PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size))));
        return DomainMapper.toPagedResponse(result, DomainMapper::toEventResponse);
    }

    @Transactional(readOnly = true)
    public EventResponse get(AuthPrincipal principal, String eventId) {
        return DomainMapper.toEventResponse(requireOwnedEvent(principal, eventId));
    }

    @Transactional
    public EventResponse create(AuthPrincipal principal, EventRequest req) {
        Organization org = organizationService.requireOrg(principal);
        String name = req.getName().trim();
        String slug = resolveUniqueSlug(req.getSlug(), name, null);

        List<SectionDto> sections = (req.getSections() == null || req.getSections().isEmpty())
                ? defaultSections(name)
                : new ArrayList<>(req.getSections());
        List<FieldDto> fields = (req.getFields() == null || req.getFields().isEmpty())
                ? defaultFields()
                : new ArrayList<>(req.getFields());

        Event event = Event.builder()
                .organization(org)
                .name(name)
                .description(safe(req.getDescription()))
                .category(req.getCategory().trim())
                .eventDate(req.getDate())
                .startTime(defaultIfBlank(req.getTime(), "09:00"))
                .endTime(defaultIfBlank(req.getEndTime(), "17:00"))
                .venue(safe(req.getVenue()))
                .city(safe(req.getCity()))
                .address(safe(req.getAddress()))
                .online(req.isOnline())
                .meeting(safe(req.getMeeting()))
                .organizer(defaultIfBlank(req.getOrganizer(), org.getName()))
                .email(defaultIfBlank(req.getEmail(), org.getEmail()))
                .phone(safe(req.getPhone()))
                .banner(safe(req.getBanner()))
                .logo(safe(req.getLogo()))
                .status(EventStatus.fromLabel(req.getStatus()).getLabel())
                .slug(slug)
                .theme(defaultIfBlank(req.getTheme(), "#15803d"))
                .template(defaultIfBlank(req.getTemplate(), "Modern Conference"))
                .font(defaultIfBlank(req.getFont(), "Inter"))
                .radius(req.getRadius() != null ? req.getRadius() : 9)
                .spacing(req.getSpacing() != null ? req.getSpacing() : 65)
                .background(safe(req.getBackground()))
                .textColor(safe(req.getText()))
                .sectionsJson(sections)
                .fieldsJson(fields)
                .build();

        return DomainMapper.toEventResponse(eventRepository.save(event));
    }

    @Transactional
    public EventResponse update(AuthPrincipal principal, String eventId, EventRequest req) {
        Event event = requireOwnedEvent(principal, eventId);
        String name = req.getName().trim();
        String slug = resolveUniqueSlug(req.getSlug(), name, event.getId());

        event.setName(name);
        event.setDescription(safe(req.getDescription()));
        event.setCategory(req.getCategory().trim());
        event.setEventDate(req.getDate());
        event.setStartTime(defaultIfBlank(req.getTime(), event.getStartTime()));
        event.setEndTime(defaultIfBlank(req.getEndTime(), event.getEndTime()));
        event.setVenue(safe(req.getVenue()));
        event.setCity(safe(req.getCity()));
        event.setAddress(safe(req.getAddress()));
        event.setOnline(req.isOnline());
        event.setMeeting(safe(req.getMeeting()));
        if (req.getOrganizer() != null) {
            event.setOrganizer(req.getOrganizer().trim());
        }
        if (req.getEmail() != null) {
            event.setEmail(req.getEmail().trim());
        }
        event.setPhone(safe(req.getPhone()));
        if (req.getBanner() != null) {
            event.setBanner(req.getBanner().trim());
        }
        if (req.getLogo() != null) {
            event.setLogo(req.getLogo().trim());
        }
        if (req.getStatus() != null && !req.getStatus().isBlank()) {
            event.setStatus(EventStatus.fromLabel(req.getStatus()).getLabel());
        }
        event.setSlug(slug);
        if (req.getTheme() != null && !req.getTheme().isBlank()) {
            event.setTheme(req.getTheme().trim());
        }
        if (req.getTemplate() != null && !req.getTemplate().isBlank()) {
            event.setTemplate(req.getTemplate().trim());
        }
        if (req.getFont() != null && !req.getFont().isBlank()) {
            event.setFont(req.getFont().trim());
        }
        if (req.getRadius() != null) {
            event.setRadius(req.getRadius());
        }
        if (req.getSpacing() != null) {
            event.setSpacing(req.getSpacing());
        }
        if (req.getBackground() != null) {
            event.setBackground(req.getBackground().trim());
        }
        if (req.getText() != null) {
            event.setTextColor(req.getText().trim());
        }
        if (req.getSections() != null) {
            event.setSectionsJson(new ArrayList<>(req.getSections()));
        }
        if (req.getFields() != null) {
            event.setFieldsJson(new ArrayList<>(req.getFields()));
        }

        return DomainMapper.toEventResponse(eventRepository.save(event));
    }

    @Transactional
    public void delete(AuthPrincipal principal, String eventId) {
        Event event = requireOwnedEvent(principal, eventId);
        // Remove registrations first because registrations.ticket_id has ON DELETE RESTRICT
        registrationRepository.deleteByEventId(event.getId());
        eventRepository.delete(event);
    }

    @Transactional
    public EventResponse updateStatus(AuthPrincipal principal, String eventId, EventStatus nextStatus) {
        Event event = requireOwnedEvent(principal, eventId);
        event.setStatus(nextStatus.getLabel());
        Event saved = eventRepository.save(event);
        if (nextStatus == EventStatus.CANCELLED) {
            List<Registration> regs = registrationRepository.findByEventIdOrderByRegisteredAtDesc(saved.getId());
            for (Registration reg : regs) {
                if (!"Cancelled".equalsIgnoreCase(reg.getStatus())) {
                    mailService.sendEventCancelled(
                            reg.getEmail(), reg.getName(), saved.getName(), reg.getRegistrationCode());
                }
            }
        }
        notificationSocketHandler.notifyOrganization(
                saved.getOrganization().getId(),
                "EVENT_UPDATED",
                "Event Status Updated",
                saved.getName() + " is now " + saved.getStatus() + ".",
                saved.getId(),
                null);
        return DomainMapper.toEventResponse(saved);
    }

    @Transactional(readOnly = true)
    public LandingPageResponse getLandingPage(AuthPrincipal principal, String eventId) {
        return DomainMapper.toLandingPageResponse(requireOwnedEvent(principal, eventId));
    }

    @Transactional
    public LandingPageResponse saveLandingPage(
            AuthPrincipal principal, String eventId, LandingPageUpdateRequest req) {
        Event event = requireOwnedEvent(principal, eventId);
        if (req.getTheme() != null && !req.getTheme().isBlank()) {
            event.setTheme(req.getTheme().trim());
        }
        if (req.getTemplate() != null && !req.getTemplate().isBlank()) {
            event.setTemplate(req.getTemplate().trim());
        }
        if (req.getFont() != null && !req.getFont().isBlank()) {
            event.setFont(req.getFont().trim());
        }
        if (req.getRadius() != null) {
            event.setRadius(req.getRadius());
        }
        if (req.getSpacing() != null) {
            event.setSpacing(req.getSpacing());
        }
        if (req.getBackground() != null) {
            event.setBackground(req.getBackground().trim());
        }
        if (req.getText() != null) {
            event.setTextColor(req.getText().trim());
        }
        if (req.getSections() != null) {
            event.setSectionsJson(new ArrayList<>(req.getSections()));
        }
        return DomainMapper.toLandingPageResponse(eventRepository.save(event));
    }

    @Transactional(readOnly = true)
    public RegistrationFormResponse getRegistrationForm(AuthPrincipal principal, String eventId) {
        Event event = requireOwnedEvent(principal, eventId);
        return RegistrationFormResponse.builder()
                .eventId(event.getId())
                .fields(event.getFieldsJson())
                .build();
    }

    @Transactional
    public RegistrationFormResponse saveRegistrationForm(
            AuthPrincipal principal, String eventId, RegistrationFormUpdateRequest req) {
        Event event = requireOwnedEvent(principal, eventId);
        event.setFieldsJson(new ArrayList<>(req.getFields()));
        Event saved = eventRepository.save(event);
        return RegistrationFormResponse.builder()
                .eventId(saved.getId())
                .fields(saved.getFieldsJson())
                .build();
    }

    public Event requireOwnedEvent(AuthPrincipal principal, String eventId) {
        Organization org = organizationService.requireOrg(principal);
        return eventRepository.findByIdAndOrganizationId(eventId, org.getId())
                .orElseThrow(() -> ApiException.notFound("Event not found."));
    }

    private String resolveUniqueSlug(String requestedSlug, String fallbackName, String existingEventId) {
        boolean explicit = requestedSlug != null && !requestedSlug.isBlank();
        String base = SlugUtil.slugify(explicit ? requestedSlug : fallbackName);
        if (explicit) {
            boolean taken = existingEventId == null
                    ? eventRepository.existsBySlug(base)
                    : eventRepository.existsBySlugAndIdNot(base, existingEventId);
            if (taken) {
                throw ApiException.conflict("That event URL slug is already in use.");
            }
            return base;
        }
        String candidate = base;
        int suffix = 2;
        while (existingEventId == null
                ? eventRepository.existsBySlug(candidate)
                : eventRepository.existsBySlugAndIdNot(candidate, existingEventId)) {
            candidate = base + "-" + suffix++;
        }
        return candidate;
    }

    private static List<SectionDto> defaultSections(String eventName) {
        return List.of(
                SectionDto.builder()
                        .id("hero")
                        .type("Hero")
                        .title(eventName)
                        .body("Where ideas connect. And possibilities begin.")
                        .enabled(true)
                        .build(),
                SectionDto.builder()
                        .id("about")
                        .type("About the Event")
                        .title("A day of ideas, inspiration, and connection.")
                        .body("Join a community of forward-thinking people for insightful conversations, hands-on experiences, and meaningful connections.")
                        .enabled(true)
                        .build(),
                SectionDto.builder()
                        .id("schedule")
                        .type("Event Schedule")
                        .title("The agenda")
                        .body("09:00 — Welcome & networking\n10:00 — Opening keynote\n12:00 — Community lunch\n14:00 — Interactive workshops")
                        .enabled(true)
                        .build());
    }

    private static List<FieldDto> defaultFields() {
        return List.of(
                FieldDto.builder()
                        .id("name")
                        .type("Short Text")
                        .label("Full name")
                        .placeholder("Your full name")
                        .required(true)
                        .options("")
                        .help("")
                        .min(0)
                        .max(100)
                        .build(),
                FieldDto.builder()
                        .id("email")
                        .type("Email")
                        .label("Email address")
                        .placeholder("you@example.com")
                        .required(true)
                        .options("")
                        .help("")
                        .min(0)
                        .max(150)
                        .build());
    }

    private static String safe(String value) {
        return value == null ? "" : value.trim();
    }

    private static String defaultIfBlank(String value, String fallback) {
        return (value == null || value.isBlank()) ? fallback : value.trim();
    }
}
