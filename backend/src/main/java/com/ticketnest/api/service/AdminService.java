package com.ticketnest.api.service;

import com.ticketnest.api.dto.common.PagedResponse;
import com.ticketnest.api.dto.response.AdminDashboardResponse;
import com.ticketnest.api.dto.response.AdminOrganizationResponse;
import com.ticketnest.api.dto.response.EventResponse;
import com.ticketnest.api.dto.response.ParticipantResponse;
import com.ticketnest.api.entity.Event;
import com.ticketnest.api.entity.Organization;
import com.ticketnest.api.entity.enums.EventStatus;
import com.ticketnest.api.exception.ApiException;
import com.ticketnest.api.mapper.DomainMapper;
import com.ticketnest.api.repository.EventRepository;
import com.ticketnest.api.repository.OrganizationRepository;
import com.ticketnest.api.repository.RegistrationRepository;
import com.ticketnest.api.websocket.NotificationSocketHandler;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final OrganizationRepository organizationRepository;
    private final EventRepository eventRepository;
    private final RegistrationRepository registrationRepository;
    private final NotificationSocketHandler notificationSocketHandler;

    @Transactional(readOnly = true)
    public AdminDashboardResponse dashboard() {
        List<AdminOrganizationResponse> orgs = organizations();
        List<EventResponse> events = events();
        long activeOrgs = orgs.stream().filter(AdminOrganizationResponse::isActive).count();
        long publishedEvents = events.stream()
                .filter(e -> EventStatus.PUBLISHED.getLabel().equals(e.getStatus()))
                .count();
        long totalRegs = registrationRepository.count();

        return AdminDashboardResponse.builder()
                .totalOrganizations(orgs.size())
                .activeOrganizations(activeOrgs)
                .inactiveOrganizations(orgs.size() - activeOrgs)
                .totalEvents(events.size())
                .publishedEvents(publishedEvents)
                .totalRegistrations(totalRegs)
                .organizations(orgs)
                .events(events)
                .build();
    }

    @Transactional(readOnly = true)
    public List<AdminOrganizationResponse> organizations() {
        return organizationRepository.findAll().stream()
                .map(this::toOrgResponse)
                .toList();
    }

    @Transactional
    public AdminOrganizationResponse setOrganizationActive(String organizationId, boolean active) {
        Organization org = organizationRepository.findById(organizationId)
                .orElseThrow(() -> ApiException.notFound("Organization not found."));
        org.setActive(active);
        return toOrgResponse(organizationRepository.save(org));
    }

    @Transactional(readOnly = true)
    public List<EventResponse> events() {
        return eventRepository.findAllByOrderByEventDateAsc().stream()
                .map(DomainMapper::toEventResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<EventResponse> eventsPaged(int page, int size) {
        return DomainMapper.toPagedResponse(
                eventRepository.findAllByOrderByEventDateAsc(
                        PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)))),
                DomainMapper::toEventResponse);
    }

    @Transactional(readOnly = true)
    public List<ParticipantResponse> registrations() {
        return registrationRepository.findAllByOrderByRegisteredAtDesc().stream()
                .map(DomainMapper::toParticipantResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<ParticipantResponse> registrationsPaged(int page, int size) {
        return DomainMapper.toPagedResponse(
                registrationRepository.findAllByOrderByRegisteredAtDesc(
                        PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)))),
                DomainMapper::toParticipantResponse);
    }

    @Transactional
    public EventResponse takeDownEvent(String eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> ApiException.notFound("Event not found."));
        event.setStatus(EventStatus.UNPUBLISHED.getLabel());
        Event saved = eventRepository.save(event);
        notificationSocketHandler.notifyOrganization(
                saved.getOrganization().getId(),
                "EVENT_TAKEN_DOWN",
                "Event Unpublished by Admin",
                saved.getName() + " was unpublished by platform administration.",
                saved.getId(),
                null);
        return DomainMapper.toEventResponse(saved);
    }

    private AdminOrganizationResponse toOrgResponse(Organization org) {
        return DomainMapper.toAdminOrganization(
                org,
                eventRepository.countByOrganizationId(org.getId()),
                registrationRepository.countByEventOrganizationId(org.getId()));
    }
}
