package com.ticketnest.api.service;

import com.ticketnest.api.exception.ApiException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileStorageService {

    private static final Map<String, String> IMAGE_EXT = Map.of(
            "image/png", ".png",
            "image/jpeg", ".jpg",
            "image/webp", ".webp",
            "image/gif", ".gif");

    private static final Map<String, String> ATTACHMENT_EXT = Map.of(
            "image/png", ".png",
            "image/jpeg", ".jpg",
            "image/webp", ".webp",
            "image/gif", ".gif",
            "application/pdf", ".pdf");

    @Value("${app.storage.upload-dir:./uploads}")
    private String uploadDir;

    public String storeImage(MultipartFile file) {
        return store(file, IMAGE_EXT, "Only PNG, JPEG, WebP, and GIF images are supported.");
    }

    public String storeAttachment(MultipartFile file) {
        return store(file, ATTACHMENT_EXT, "Only PNG, JPEG, WebP, GIF, and PDF files are supported.");
    }

    private String store(MultipartFile file, Map<String, String> allowedExtensions, String errorMessage) {
        if (file == null || file.isEmpty()) {
            return "";
        }
        String contentType = file.getContentType();
        String ext = contentType == null ? null : allowedExtensions.get(contentType);
        if (ext == null) {
            throw ApiException.badRequest(errorMessage);
        }
        if (file.getSize() > 5L * 1024L * 1024L) {
            throw ApiException.badRequest("Uploaded file must be 5 MB or smaller.");
        }
        try {
            Path root = Paths.get(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(root);
            String filename = UUID.randomUUID() + ext;
            Files.copy(file.getInputStream(), root.resolve(filename), StandardCopyOption.REPLACE_EXISTING);
            return "/uploads/" + filename;
        } catch (IOException ex) {
            throw ApiException.badRequest("Could not store uploaded file.");
        }
    }
}
