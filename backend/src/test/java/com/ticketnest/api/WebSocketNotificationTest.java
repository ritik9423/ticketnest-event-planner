package com.ticketnest.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.time.LocalDate;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class WebSocketNotificationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void webSocketPushesLiveRegistrationOnlyToOwningOrganization() throws Exception {
        String orgAToken = signup("WS Org A", "wsa@example.com");
        String orgBToken = signup("WS Org B", "wsb@example.com");

        // Invalid token must fail handshake
        StandardWebSocketClient client = new StandardWebSocketClient();
        assertThrows(Exception.class, () -> client.execute(
                new TextWebSocketHandler(),
                null,
                URI.create("ws://localhost:" + port + "/ws/notifications?token=invalid-jwt"))
                .get(5, TimeUnit.SECONDS));

        BlockingQueue<String> orgAMessages = new LinkedBlockingQueue<>();
        BlockingQueue<String> orgBMessages = new LinkedBlockingQueue<>();

        WebSocketSession sessionA = client.execute(new TextWebSocketHandler() {
            @Override
            protected void handleTextMessage(WebSocketSession session, TextMessage message) {
                orgAMessages.offer(message.getPayload());
            }
        }, null, URI.create("ws://localhost:" + port + "/ws/notifications?token=" + orgAToken))
                .get(5, TimeUnit.SECONDS);

        WebSocketSession sessionB = client.execute(new TextWebSocketHandler() {
            @Override
            protected void handleTextMessage(WebSocketSession session, TextMessage message) {
                orgBMessages.offer(message.getPayload());
            }
        }, null, URI.create("ws://localhost:" + port + "/ws/notifications?token=" + orgBToken))
                .get(5, TimeUnit.SECONDS);

        try {
            // Create, add ticket, and publish an event in Org A
            HttpHeaders headersA = jsonHeaders(orgAToken);
            ResponseEntity<JsonNode> eventRes = restTemplate.postForEntity(
                    "/events",
                    new HttpEntity<>(Map.of(
                            "name", "Live WS Conf",
                            "category", "Conference",
                            "date", LocalDate.now().plusDays(12).toString()), headersA),
                    JsonNode.class);
            assertEquals(HttpStatus.CREATED, eventRes.getStatusCode());
            String eventId = eventRes.getBody().get("id").asText();
            String slug = eventRes.getBody().get("slug").asText();

            ResponseEntity<JsonNode> ticketRes = restTemplate.postForEntity(
                    "/events/" + eventId + "/tickets",
                    new HttpEntity<>(Map.of(
                            "name", "Free Pass",
                            "capacity", 50,
                            "closed", false,
                            "start", LocalDate.now().minusDays(1).toString(),
                            "end", LocalDate.now().plusDays(10).toString()), headersA),
                    JsonNode.class);
            assertEquals(HttpStatus.CREATED, ticketRes.getStatusCode());
            String ticketId = ticketRes.getBody().get("id").asText();

            restTemplate.postForEntity("/events/" + eventId + "/publish", new HttpEntity<>(headersA), JsonNode.class);
            orgAMessages.clear();

            // Register public attendee on Org A's event
            HttpHeaders pubHeaders = new HttpHeaders();
            pubHeaders.setContentType(MediaType.APPLICATION_JSON);
            ResponseEntity<JsonNode> regRes = restTemplate.postForEntity(
                    "/public/events/" + slug + "/registrations",
                    new HttpEntity<>(Map.of(
                            "ticketId", ticketId,
                            "name", "Live Attendee",
                            "email", "live@example.com"), pubHeaders),
                    JsonNode.class);
            assertEquals(HttpStatus.CREATED, regRes.getStatusCode());

            String receivedA = orgAMessages.poll(5, TimeUnit.SECONDS);
            assertNotNull(receivedA, "Org A should receive live WebSocket notification");
            JsonNode frame = objectMapper.readTree(receivedA);
            assertEquals("REGISTRATION_CREATED", frame.get("type").asText());
            assertEquals(eventId, frame.get("eventId").asText());

            // Org B must NEVER receive Org A's registration notification
            assertNull(orgBMessages.poll(600, TimeUnit.MILLISECONDS));
        } finally {
            sessionA.close();
            sessionB.close();
        }
    }

    private String signup(String orgName, String email) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        ResponseEntity<JsonNode> res = restTemplate.postForEntity(
                "/auth/signup",
                new HttpEntity<>(Map.of(
                        "organizationName", orgName,
                        "email", email,
                        "password", "Password123!"), headers),
                JsonNode.class);
        assertEquals(HttpStatus.CREATED, res.getStatusCode());
        return res.getBody().get("accessToken").asText();
    }

    private static HttpHeaders jsonHeaders(String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(token);
        return headers;
    }
}
