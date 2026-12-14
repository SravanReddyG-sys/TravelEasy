package com.traveleasy.notification.controller;

import com.traveleasy.notification.model.ContactInquiry;
import com.traveleasy.notification.repository.ContactInquiryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Unauthenticated public endpoint allowing visitors to submit support or general contact inquiries.
 */
@RestController
@RequestMapping("/api/notifications/public/contact")
@RequiredArgsConstructor
public class PublicContactController {

    private final ContactInquiryRepository contactInquiryRepository;

    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "^[a-zA-Z0-9_+&*-]+(?:\\.[a-zA-Z0-9_+&*-]+)*@(?:[a-zA-Z0-9-]+\\.)+[a-zA-Z]{2,7}$"
    );

    private static final Set<String> ALLOWED_CATEGORIES = Set.of(
            "GENERAL",
            "BOOKING",
            "HOTEL",
            "CANCELLATION",
            "PAYMENT",
            "PARTNERSHIP"
    );

    @PostMapping
    public ResponseEntity<Map<String, Object>> submitInquiry(@RequestBody(required = false) Map<String, String> request) {
        if (request == null) {
            return badRequest("Inquiry payload is required.");
        }

        String name = trimToNull(request.get("name"));
        String rawEmail = trimToNull(request.get("email"));
        String phone = trimToNull(request.get("phone"));
        String rawCategory = trimToNull(request.get("category"));
        String subject = trimToNull(request.get("subject"));
        String message = trimToNull(request.get("message"));

        if (name == null || name.length() < 2 || name.length() > 120) {
            return badRequest("Please enter your full name (2 to 120 characters).");
        }

        if (rawEmail == null) {
            return badRequest("Please enter a valid email address.");
        }
        String normalizedEmail = rawEmail.toLowerCase();
        if (!EMAIL_PATTERN.matcher(normalizedEmail).matches() || normalizedEmail.length() > 150) {
            return badRequest("Please enter a valid email address.");
        }

        if (phone != null && phone.length() > 30) {
            return badRequest("Phone number must be 30 characters or fewer.");
        }

        if (subject == null || subject.length() < 3 || subject.length() > 200) {
            return badRequest("Please enter a concise subject (3 to 200 characters).");
        }

        if (message == null || message.length() < 10 || message.length() > 2000) {
            return badRequest("Please describe your inquiry in at least 10 characters (max 2000).");
        }

        String normalizedCategory = rawCategory != null ? rawCategory.toUpperCase() : "GENERAL";
        if (!ALLOWED_CATEGORIES.contains(normalizedCategory)) {
            normalizedCategory = "GENERAL";
        }

        String referenceCode = "INQ-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        ContactInquiry inquiry = ContactInquiry.builder()
                .referenceCode(referenceCode)
                .name(name)
                .email(normalizedEmail)
                .phone(phone)
                .category(normalizedCategory)
                .subject(subject)
                .message(message)
                .status("OPEN")
                .createdAt(LocalDateTime.now())
                .build();

        ContactInquiry saved = contactInquiryRepository.save(inquiry);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", "RECEIVED");
        body.put("referenceCode", saved.getReferenceCode());
        body.put("category", saved.getCategory());
        body.put("message", "Thank you for contacting Travel Easy! Reference " + saved.getReferenceCode()
                + " has been logged. Our support team typically replies within 2–4 business hours (under 24 hours).");
        body.put("createdAt", saved.getCreatedAt().toString());
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    private ResponseEntity<Map<String, Object>> badRequest(String message) {
        return ResponseEntity.badRequest().body(Map.of(
                "status", "VALIDATION_ERROR",
                "message", message
        ));
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
