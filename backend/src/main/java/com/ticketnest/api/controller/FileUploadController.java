package com.ticketnest.api.controller;

import com.ticketnest.api.exception.ApiException;
import com.ticketnest.api.service.FileStorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/files")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ORG_ADMIN', 'EVENT_STAFF', 'PLATFORM_ADMIN')")
@Tag(name = "Files", description = "Image upload helper for organization logos and event banners")
public class FileUploadController {

    private final FileStorageService fileStorageService;

    @Operation(summary = "Upload a PNG, JPEG, WebP, or GIF image (max 5 MB)")
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> upload(@RequestPart("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Please select an image file to upload.");
        }
        String url = fileStorageService.storeImage(file);
        return Map.of("url", url);
    }
}
