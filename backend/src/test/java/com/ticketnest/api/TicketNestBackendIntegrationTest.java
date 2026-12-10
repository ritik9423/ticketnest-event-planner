package com.ticketnest.api;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TicketNestBackendIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullEndToEndFlow_organizerPublicAdminAndTenantIsolation() throws Exception {
        // 1. Signup Org A
        MvcResult orgASignup = mockMvc.perform(post("/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "organizationName", "Acme Collective",
                                "fullName", "Ritik Kumar",
                                "email", "acme@example.com",
                                "password", "Password123!"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.role").value("ORG_ADMIN"))
                .andReturn();

        JsonNode orgAJson = objectMapper.readTree(orgASignup.getResponse().getContentAsString());
        String orgAToken = orgAJson.get("accessToken").asText();
        String orgAId = orgAJson.get("organization").get("id").asText();

        // 2. Signup Org B for tenant isolation checks
        MvcResult orgBSignup = mockMvc.perform(post("/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "organizationName", "Beta Labs",
                                "email", "beta@example.com",
                                "password", "Password123!"))))
                .andExpect(status().isCreated())
                .andReturn();
        String orgBToken = objectMapper.readTree(orgBSignup.getResponse().getContentAsString())
                .get("accessToken")
                .asText();

        // 3. Admin login
        MvcResult adminLogin = mockMvc.perform(post("/admin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin@ticketnest.test",
                                "password", "AdminPassword123!"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("PLATFORM_ADMIN"))
                .andReturn();
        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString())
                .get("accessToken")
                .asText();

        // Org admin cannot access /admin endpoints
        mockMvc.perform(get("/admin/organizations")
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isForbidden());

        // 4. Create Event in Org A
        LocalDate eventDate = LocalDate.now().plusDays(30);
        MvcResult createdEvent = mockMvc.perform(post("/events")
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "TechForward Summit 2027",
                                "description", "Annual builders summit",
                                "category", "Conference",
                                "date", eventDate.toString(),
                                "venue", "Moscone Center",
                                "city", "San Francisco"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("techforward-summit-2027"))
                .andExpect(jsonPath("$.status").value("Draft"))
                .andReturn();

        String eventId = objectMapper.readTree(createdEvent.getResponse().getContentAsString())
                .get("id")
                .asText();

        // Org B cannot read Org A's event
        mockMvc.perform(get("/events/" + eventId)
                        .header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isNotFound());

        // 5. Update Landing Page & Registration Form
        mockMvc.perform(put("/events/" + eventId + "/landing-page")
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "theme", "#4f46e5",
                                "template", "Modern Conference",
                                "font", "Inter",
                                "radius", 12,
                                "spacing", 60,
                                "sections", List.of(Map.of(
                                        "id", "hero",
                                        "type", "Hero",
                                        "title", "TechForward Summit 2027",
                                        "body", "Meet the builders.",
                                        "enabled", true))))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.theme").value("#4f46e5"))
                .andExpect(jsonPath("$.sections", hasSize(1)));

        mockMvc.perform(put("/events/" + eventId + "/registration-form")
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fields", List.of(
                                        Map.of("id", "name", "type", "Short Text", "label", "Full name",
                                                "placeholder", "Your name", "required", true, "options", "",
                                                "help", "", "min", 2, "max", 100),
                                        Map.of("id", "email", "type", "Email", "label", "Email address",
                                                "placeholder", "you@example.com", "required", true, "options", "",
                                                "help", "", "min", 0, "max", 150))))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fields", hasSize(2)));

        // 6. Create Free Ticket Category (capacity = 1 to test sell-out)
        LocalDate start = LocalDate.now().minusDays(1);
        LocalDate end = LocalDate.now().plusDays(25);
        MvcResult createdTicket = mockMvc.perform(post("/events/" + eventId + "/tickets")
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "General Pass",
                                "description", "Full access",
                                "capacity", 1,
                                "closed", false,
                                "start", start.toString(),
                                "end", end.toString()))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.capacity").value(1))
                .andReturn();

        String ticketId = objectMapper.readTree(createdTicket.getResponse().getContentAsString())
                .get("id")
                .asText();

        // Draft event is not publicly visible
        mockMvc.perform(get("/public/events/techforward-summit-2027"))
                .andExpect(status().isNotFound());

        // 7. Publish event
        mockMvc.perform(post("/events/" + eventId + "/publish")
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Published"));

        // Public discovery & event slug page now visible
        mockMvc.perform(get("/public/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].slug").value("techforward-summit-2027"));

        // 8. Public Registration succeeds for 1st attendee
        MvcResult regResult = mockMvc.perform(post("/public/events/techforward-summit-2027/registrations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ticketId", ticketId,
                                "name", "Olivia Rhye",
                                "email", "olivia@example.com",
                                "phone", "+1 415 555 0120",
                                "answers", Map.of("name", "Olivia Rhye", "email", "olivia@example.com")))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("Confirmed"))
                .andExpect(jsonPath("$.ticket").value("General Pass"))
                .andReturn();

        JsonNode regNode = objectMapper.readTree(regResult.getResponse().getContentAsString());
        String regId = regNode.get("id").asText();
        String regCode = regNode.get("registrationCode").asText();

        // Lookup confirmation by code (must not leak private email/phone/answers)
        mockMvc.perform(get("/public/registrations/" + regCode))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.registrationCode").value(regCode))
                .andExpect(jsonPath("$.name").value("Olivia Rhye"))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.answers").doesNotExist());

        // Lookup by internal UUID must fail on public endpoint
        mockMvc.perform(get("/public/registrations/" + regId))
                .andExpect(status().isNotFound());

        // Cross-tenant isolation: Org B cannot view/edit/delete/export Org A's event, tickets, or participants
        mockMvc.perform(get("/events").header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
        mockMvc.perform(get("/registrations").header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
        mockMvc.perform(get("/dashboard").header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEvents").value(0))
                .andExpect(jsonPath("$.totalRegistrations").value(0));
        mockMvc.perform(get("/organization").header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Beta Labs"));
        mockMvc.perform(get("/events/" + eventId + "/participants").header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/events/" + eventId + "/participants/export").header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/events/" + eventId + "/tickets").header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/events/" + eventId + "/analytics").header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/events/" + eventId + "/landing-page")
                        .header("Authorization", "Bearer " + orgBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"theme\":\"#000000\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/events/" + eventId).header("Authorization", "Bearer " + orgBToken))
                .andExpect(status().isNotFound());

        // Duplicate email blocked (409)
        mockMvc.perform(post("/public/events/techforward-summit-2027/registrations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ticketId", ticketId,
                                "name", "Olivia Rhye",
                                "email", "olivia@example.com"))))
                .andExpect(status().isConflict());

        // Second attendee blocked because capacity = 1 (sold out, 409)
        mockMvc.perform(post("/public/events/techforward-summit-2027/registrations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ticketId", ticketId,
                                "name", "Phoenix Baker",
                                "email", "phoenix@example.com"))))
                .andExpect(status().isConflict());

        // Cannot delete ticket that has registrations
        mockMvc.perform(delete("/events/" + eventId + "/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isConflict());

        // 9. Check-in participant & CSV export
        mockMvc.perform(put("/events/" + eventId + "/participants/" + regId + "/status")
                        .header("Authorization", "Bearer " + orgAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "Checked In"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Checked In"));

        mockMvc.perform(get("/events/" + eventId + "/participants/export")
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("text/csv")))
                .andExpect(content().string(containsString("olivia@example.com")));

        // 10. Dashboard & Analytics
        mockMvc.perform(get("/dashboard")
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEvents").value(1))
                .andExpect(jsonPath("$.activeEvents").value(1))
                .andExpect(jsonPath("$.totalRegistrations").value(1));

        mockMvc.perform(get("/events/" + eventId + "/analytics")
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCapacity").value(1))
                .andExpect(jsonPath("$.totalUsed").value(1))
                .andExpect(jsonPath("$.capacityUsedPercent").value(100))
                .andExpect(jsonPath("$.checkedInCount").value(1));

        // 11. Platform Admin governance: take-down event & deactivate org
        mockMvc.perform(get("/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrganizations").value(2))
                .andExpect(jsonPath("$.totalEvents").value(1));

        mockMvc.perform(post("/admin/events/" + eventId + "/take-down")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Unpublished"));

        mockMvc.perform(put("/admin/organizations/" + orgAId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("active", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        // Deactivated org's JWT is immediately rejected
        mockMvc.perform(get("/events")
                        .header("Authorization", "Bearer " + orgAToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void organizationProfileTicketsValidationAndEventDeletionRules() throws Exception {
        MvcResult signup = mockMvc.perform(post("/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "organizationName", "Gamma Events",
                                "email", "gamma@example.com",
                                "password", "Password123!"))))
                .andExpect(status().isCreated())
                .andReturn();

        String token = objectMapper.readTree(signup.getResponse().getContentAsString())
                .get("accessToken")
                .asText();

        // Update organization profile & password
        mockMvc.perform(put("/organization")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Gamma Events Pro",
                                "email", "gamma@example.com",
                                "phone", "+91 9876543210",
                                "description", "Community events"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Gamma Events Pro"));

        mockMvc.perform(put("/organization/password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", "Password123!",
                                "newPassword", "NewPassword123!"))))
                .andExpect(status().isOk());

        // Create & publish event
        MvcResult eventRes = mockMvc.perform(post("/events")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Gamma Meetup",
                                "category", "Meetup",
                                "date", LocalDate.now().plusDays(10).toString()))))
                .andExpect(status().isCreated())
                .andReturn();

        String eventId = objectMapper.readTree(eventRes.getResponse().getContentAsString())
                .get("id")
                .asText();

        mockMvc.perform(post("/events/" + eventId + "/publish")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // Create two tickets: one unused (to delete), one closed (to reject registration)
        MvcResult unusedTicketRes = mockMvc.perform(post("/events/" + eventId + "/tickets")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Early Bird",
                                "capacity", 10,
                                "closed", false,
                                "start", LocalDate.now().minusDays(1).toString(),
                                "end", LocalDate.now().plusDays(5).toString()))))
                .andExpect(status().isCreated())
                .andReturn();
        String unusedTicketId = objectMapper.readTree(unusedTicketRes.getResponse().getContentAsString())
                .get("id")
                .asText();

        mockMvc.perform(delete("/events/" + eventId + "/tickets/" + unusedTicketId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        MvcResult closedTicketRes = mockMvc.perform(post("/events/" + eventId + "/tickets")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "VIP Pass",
                                "capacity", 5,
                                "closed", true,
                                "start", LocalDate.now().minusDays(1).toString(),
                                "end", LocalDate.now().plusDays(5).toString()))))
                .andExpect(status().isCreated())
                .andReturn();
        String closedTicketId = objectMapper.readTree(closedTicketRes.getResponse().getContentAsString())
                .get("id")
                .asText();

        // Invalid email rejected with 400
        mockMvc.perform(post("/public/events/gamma-meetup/registrations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ticketId", closedTicketId,
                                "name", "Alex",
                                "email", "not-an-email"))))
                .andExpect(status().isBadRequest());

        // Closed ticket rejected with 409
        mockMvc.perform(post("/public/events/gamma-meetup/registrations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ticketId", closedTicketId,
                                "name", "Alex",
                                "email", "alex@example.com"))))
                .andExpect(status().isConflict());

        // Close registration on event & delete event cleanly
        mockMvc.perform(post("/events/" + eventId + "/close-registration")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Registration Closed"));

        mockMvc.perform(delete("/events/" + eventId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    void staffRbacQrCheckInLogoutRevocationPaginationAndPublicAttachment() throws Exception {
        MvcResult signup = mockMvc.perform(post("/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "organizationName", "Delta Works",
                                "email", "delta@example.com",
                                "password", "Password123!"))))
                .andExpect(status().isCreated())
                .andReturn();
        String adminToken = objectMapper.readTree(signup.getResponse().getContentAsString())
                .get("accessToken")
                .asText();

        // Add EVENT_STAFF member
        mockMvc.perform(post("/organization/members")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Staff Scanner",
                                "email", "staff@delta.example",
                                "password", "StaffPass123!",
                                "role", "EVENT_STAFF"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("EVENT_STAFF"));

        // Staff logs in via /auth/login
        MvcResult staffLogin = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "staff@delta.example",
                                "password", "StaffPass123!"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("EVENT_STAFF"))
                .andReturn();
        String staffToken = objectMapper.readTree(staffLogin.getResponse().getContentAsString())
                .get("accessToken")
                .asText();

        // Admin creates & publishes event + ticket
        MvcResult eventRes = mockMvc.perform(post("/events")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Delta Expo",
                                "category", "Conference",
                                "date", LocalDate.now().plusDays(15).toString()))))
                .andExpect(status().isCreated())
                .andReturn();
        String eventId = objectMapper.readTree(eventRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/events/" + eventId + "/publish")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        MvcResult ticketRes = mockMvc.perform(post("/events/" + eventId + "/tickets")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Standard",
                                "capacity", 20,
                                "closed", false,
                                "start", LocalDate.now().minusDays(1).toString(),
                                "end", LocalDate.now().plusDays(10).toString()))))
                .andExpect(status().isCreated())
                .andReturn();
        String ticketId = objectMapper.readTree(ticketRes.getResponse().getContentAsString()).get("id").asText();

        // Public PDF attachment upload + registration
        MockMultipartFile pdf = new MockMultipartFile(
                "file", "resume.pdf", "application/pdf", "%PDF-1.4 sample".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/public/events/delta-expo/attachments").file(pdf))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value(containsString("/uploads/")));

        MvcResult regRes = mockMvc.perform(post("/public/events/delta-expo/registrations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ticketId", ticketId,
                                "name", "Sam Rivera",
                                "email", "sam@example.com"))))
                .andExpect(status().isCreated())
                .andReturn();
        String regCode = objectMapper.readTree(regRes.getResponse().getContentAsString())
                .get("registrationCode")
                .asText();

        // Staff CAN view events, check in by QR code, and view paged participants
        mockMvc.perform(get("/events/paged").header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(post("/events/" + eventId + "/check-in/" + regCode)
                        .header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Checked In"));

        mockMvc.perform(get("/registrations/paged").header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)));

        mockMvc.perform(get("/dashboard").header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.weeklyComparison", hasSize(7)))
                .andExpect(jsonPath("$.currentPeriodRegistrations").value(1));

        // Staff CANNOT delete events or update org settings (403 Forbidden)
        mockMvc.perform(delete("/events/" + eventId).header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/organization")
                        .header("Authorization", "Bearer " + staffToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Hacked",
                                "email", "hack@example.com"))))
                .andExpect(status().isForbidden());

        // Logout immediately revokes token
        mockMvc.perform(post("/auth/logout").header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/events").header("Authorization", "Bearer " + staffToken))
                .andExpect(status().isUnauthorized());
    }
}
