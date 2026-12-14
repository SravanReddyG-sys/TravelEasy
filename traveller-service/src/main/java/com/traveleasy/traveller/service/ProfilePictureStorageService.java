package com.traveleasy.traveller.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.Set;
import java.util.UUID;

@Service
public class ProfilePictureStorageService {

    public static final long MAX_FILE_SIZE_BYTES = 1_048_576L; // 1 MB
    public static final String PICTURE_URL_PREFIX = "/api/traveller/profile/picture/";
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp"
    );

    private final Path uploadRoot;

    public ProfilePictureStorageService(@Value("${app.upload.dir:./uploads/traveller-profiles}") String uploadDir) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadRoot);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize profile picture upload directory", ex);
        }
    }

    public String storePicture(Long userId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please choose an image file to upload.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("Profile picture must not exceed 1 MB.");
        }

        String contentType = file.getContentType() != null
                ? file.getContentType().toLowerCase(Locale.ROOT)
                : "";
        if (!ALLOWED_CONTENT_TYPES.contains(contentType)) {
            throw new IllegalArgumentException("Only JPG, PNG, and WEBP image formats are supported.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to read uploaded profile picture.", ex);
        }
        if (bytes.length > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("Profile picture must not exceed 1 MB.");
        }

        String detectedExt = detectAllowedExtension(bytes, file.getOriginalFilename(), contentType);
        if (detectedExt == null) {
            throw new IllegalArgumentException("Invalid or unsupported image file. Use JPG, PNG, or WEBP.");
        }

        String filename = "traveller-" + userId + "-" + UUID.randomUUID() + "." + detectedExt;
        Path target = uploadRoot.resolve(filename).normalize();
        if (!target.startsWith(uploadRoot)) {
            throw new IllegalArgumentException("Invalid file path.");
        }

        try {
            Files.write(target, bytes);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to save profile picture.", ex);
        }
        return filename;
    }

    public Resource loadAsResource(String filename) {
        Path file = resolveSafePath(filename);
        if (!Files.exists(file) || !Files.isRegularFile(file)) {
            throw new NoSuchElementException("Profile picture not found.");
        }
        try {
            Resource resource = new UrlResource(file.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new NoSuchElementException("Profile picture is not readable.");
            }
            return resource;
        } catch (IOException ex) {
            throw new NoSuchElementException("Profile picture could not be loaded.");
        }
    }

    public void deleteByUrl(String pictureUrl) {
        if (pictureUrl == null || !pictureUrl.startsWith(PICTURE_URL_PREFIX)) {
            return;
        }
        String filename = pictureUrl.substring(PICTURE_URL_PREFIX.length());
        if (filename.isBlank()) {
            return;
        }
        try {
            Path file = resolveSafePath(filename);
            Files.deleteIfExists(file);
        } catch (IllegalArgumentException | IOException ignored) {
            // Best-effort cleanup so profile operations are never blocked by stale disk cleanup
        }
    }

    private Path resolveSafePath(String filename) {
        if (filename == null || filename.isBlank() || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            throw new IllegalArgumentException("Invalid filename.");
        }
        Path resolved = uploadRoot.resolve(filename).normalize();
        if (!resolved.startsWith(uploadRoot)) {
            throw new IllegalArgumentException("Invalid filename path.");
        }
        return resolved;
    }

    private String detectAllowedExtension(byte[] bytes, String originalFilename, String contentType) {
        if (bytes.length >= 3 && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47) {
            return "png";
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return "webp";
        }
        // Fallback only if extension and contentType strictly align
        if (originalFilename != null) {
            String lower = originalFilename.toLowerCase(Locale.ROOT);
            if ((lower.endsWith(".jpg") || lower.endsWith(".jpeg")) && (contentType.equals("image/jpeg") || contentType.equals("image/jpg"))) {
                return "jpg";
            }
            if (lower.endsWith(".png") && contentType.equals("image/png")) {
                return "png";
            }
            if (lower.endsWith(".webp") && contentType.equals("image/webp")) {
                return "webp";
            }
        }
        return null;
    }
}
