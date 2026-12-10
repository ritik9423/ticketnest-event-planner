package com.ticketnest.api.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ticketnest.api.dto.common.NotificationEventDto;
import com.ticketnest.api.entity.enums.Role;
import com.ticketnest.api.security.AuthPrincipal;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationSocketHandler extends TextWebSocketHandler {

    static final String ATTR_PRINCIPAL = "authPrincipal";

    private final ObjectMapper objectMapper;
    private final Map<String, Set<WebSocketSession>> orgSessions = new ConcurrentHashMap<>();
    private final Set<WebSocketSession> adminSessions = ConcurrentHashMap.newKeySet();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        AuthPrincipal principal = (AuthPrincipal) session.getAttributes().get(ATTR_PRINCIPAL);
        if (principal == null) {
            closeQuietly(session);
            return;
        }
        if (principal.getRole() == Role.PLATFORM_ADMIN) {
            adminSessions.add(session);
        } else if (principal.getOrganizationId() != null) {
            orgSessions
                    .computeIfAbsent(principal.getOrganizationId(), k -> ConcurrentHashMap.newKeySet())
                    .add(session);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        removeSession(session);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        removeSession(session);
        closeQuietly(session);
    }

    public void notifyOrganization(
            String organizationId,
            String type,
            String title,
            String message,
            String eventId,
            String registrationCode) {
        if (organizationId == null || organizationId.isBlank()) {
            return;
        }
        Set<WebSocketSession> sessions = orgSessions.get(organizationId);
        if (sessions == null || sessions.isEmpty()) {
            return;
        }
        broadcast(sessions, buildEvent(type, title, message, eventId, registrationCode));
    }

    public void notifyAdmins(String type, String title, String message, String eventId) {
        if (adminSessions.isEmpty()) {
            return;
        }
        broadcast(adminSessions, buildEvent(type, title, message, eventId, null));
    }

    private void broadcast(Set<WebSocketSession> sessions, NotificationEventDto payload) {
        String json;
        try {
            json = objectMapper.writeValueAsString(payload);
        } catch (Exception ex) {
            log.warn("Failed to serialize WebSocket notification: {}", ex.getMessage());
            return;
        }
        TextMessage frame = new TextMessage(json);
        for (WebSocketSession session : sessions) {
            if (!session.isOpen()) {
                sessions.remove(session);
                continue;
            }
            try {
                synchronized (session) {
                    session.sendMessage(frame);
                }
            } catch (IOException ex) {
                log.debug("Closing broken WebSocket session {}: {}", session.getId(), ex.getMessage());
                sessions.remove(session);
                closeQuietly(session);
            }
        }
    }

    private void removeSession(WebSocketSession session) {
        adminSessions.remove(session);
        Object attr = session.getAttributes().get(ATTR_PRINCIPAL);
        if (attr instanceof AuthPrincipal principal && principal.getOrganizationId() != null) {
            Set<WebSocketSession> set = orgSessions.get(principal.getOrganizationId());
            if (set != null) {
                set.remove(session);
                if (set.isEmpty()) {
                    orgSessions.remove(principal.getOrganizationId());
                }
            }
        }
    }

    private static void closeQuietly(WebSocketSession session) {
        try {
            if (session.isOpen()) {
                session.close();
            }
        } catch (IOException ignored) {
            // ignore
        }
    }

    private static NotificationEventDto buildEvent(
            String type, String title, String message, String eventId, String registrationCode) {
        return NotificationEventDto.builder()
                .id(UUID.randomUUID().toString())
                .type(type)
                .title(title)
                .message(message)
                .eventId(eventId)
                .registrationCode(registrationCode)
                .createdAt(Instant.now().toString())
                .build();
    }
}
