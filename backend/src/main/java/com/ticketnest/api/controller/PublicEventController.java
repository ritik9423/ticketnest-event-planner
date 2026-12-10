package com.ticketnest.api.controller;

import com.ticketnest.api.dto.request.PublicRegisterRequest;
import com.ticketnest.api.dto.response.EventResponse;
import com.ticketnest.api.dto.response.ParticipantResponse;
import com.ticketnest.api.dto.response.PublicRegistrationResponse;
import com.ticketnest.api.service.RegistrationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/public")
@RequiredArgsConstructor
@Tag(name = "Public Discovery & Registration", description = "Unauthenticated public event browsing and free ticket registration")
public class PublicEventController {

    private final RegistrationService registrationService;

    @Operation(summary = "Discover published public events")
    @GetMapping("/events")
    public List<EventResponse> listPublished(
            @RequestParam(value = "q", required = false) String q,
            @RequestParam(value = "category", required = false) String category) {
        return registrationService.listPublicEvents(q, category);
    }

    @Operation(summary = "Get a public event page by slug")
    @GetMapping("/events/{slug}")
    public EventResponse getBySlug(@PathVariable("slug") String slug) {
        return registrationService.getPublicEventBySlug(slug);
    }

    @Operation(summary = "Register an attendee for a free ticket on a published event")
    @PostMapping("/events/{slug}/registrations")
    @ResponseStatus(HttpStatus.CREATED)
    public ParticipantResponse register(
            @PathVariable("slug") String slug,
            @Valid @RequestBody PublicRegisterRequest req) {
        return registrationService.registerPublic(slug, req);
    }

    @Operation(summary = "Upload a form attachment (image or PDF up to 5 MB) for a published event")
    @PostMapping(value = "/events/{slug}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> uploadAttachment(
            @PathVariable("slug") String slug,
            @RequestPart("file") MultipartFile file) {
        return Map.of("url", registrationService.storePublicAttachment(slug, file));
    }

    @Operation(summary = "Lookup confirmation details by registration code")
    @GetMapping("/registrations/{code}")
    public PublicRegistrationResponse getRegistration(@PathVariable("code") String code) {
        return registrationService.getPublicRegistration(code);
    }
}
