package com.traveleasy.review.service;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Verifies traveller eligibility against booking-service for completed BUS/HOTEL reviews
 * and determines whether a PLATFORM reviewer holds at least one completed trip or stay.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ReviewEligibilityService {

    private static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");
    private static final Set<String> CONSUMED_STATUSES = Set.of("COMPLETED", "CHECKED_OUT");
    private static final Set<String> REJECTED_STATUSES = Set.of(
            "CANCELLED", "EXPIRED", "NO_SHOW", "FAILED", "INITIATED", "PENDING_PAYMENT"
    );

    private final RestTemplate restTemplate;

    @Value("${booking.service.url:http://localhost:8084}")
    private String bookingServiceUrl;

    @Value("${bus.service.url:http://localhost:8082}")
    private String busServiceUrl;

    @Getter
    @AllArgsConstructor
    public static class VerifiedBookingSummary {
        private final String bookingRef;
        private final String serviceType;
        private final Long serviceId;
        private final String serviceTitle;
        private final Long busId;

        public VerifiedBookingSummary(String bookingRef, String serviceType, Long serviceId, String serviceTitle) {
            this(bookingRef, serviceType, serviceId, serviceTitle, null);
        }
    }

    @Getter
    public static class EligibilityException extends RuntimeException {
        private final HttpStatus status;

        public EligibilityException(HttpStatus status, String message) {
            super(message);
            this.status = status;
        }
    }

    /**
     * Verifies that the booking exists, belongs to {@code customerId}, and is in a completed/consumed state.
     */
    public VerifiedBookingSummary verifyCompletedBooking(String bookingRef, Long customerId, String authHeader) {
        if (bookingRef == null || bookingRef.isBlank()) {
            throw new EligibilityException(HttpStatus.BAD_REQUEST, "A valid booking reference is required to review a trip or stay.");
        }
        if (customerId == null || customerId <= 0) {
            throw new EligibilityException(HttpStatus.UNAUTHORIZED, "Authenticated traveller identity is required.");
        }

        String url = bookingServiceUrl + "/api/bookings/ref/" + bookingRef.trim();
        ResponseEntity<Map<String, Object>> response;
        try {
            HttpHeaders headers = new HttpHeaders();
            if (authHeader != null && !authHeader.isBlank()) {
                headers.set("Authorization", authHeader);
            }
            response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    new HttpEntity<>(headers),
                    new ParameterizedTypeReference<>() {}
            );
        } catch (HttpClientErrorException.NotFound ex) {
            throw new EligibilityException(HttpStatus.BAD_REQUEST, "Booking reference not found. Only completed bookings can be reviewed.");
        } catch (HttpClientErrorException ex) {
            log.warn("Booking lookup returned {} for ref {}: {}", ex.getStatusCode(), bookingRef, ex.getMessage());
            throw new EligibilityException(HttpStatus.BAD_REQUEST, "Unable to validate booking reference.");
        } catch (ResourceAccessException ex) {
            log.warn("booking-service unreachable while verifying review eligibility for {}: {}", bookingRef, ex.getMessage());
            throw new EligibilityException(HttpStatus.SERVICE_UNAVAILABLE, "Booking verification service is temporarily unavailable. Please try again shortly.");
        } catch (Exception ex) {
            log.warn("Unexpected error verifying booking eligibility for {}: {}", bookingRef, ex.getMessage());
            throw new EligibilityException(HttpStatus.SERVICE_UNAVAILABLE, "Unable to verify booking completion right now. Please try again shortly.");
        }

        Map<String, Object> body = response != null ? response.getBody() : null;
        if (body == null || body.isEmpty()) {
            throw new EligibilityException(HttpStatus.BAD_REQUEST, "Booking reference not found. Only completed bookings can be reviewed.");
        }

        Long bookingCustomerId = parseLong(body.get("customerId"));
        if (bookingCustomerId == null || !bookingCustomerId.equals(customerId)) {
            throw new EligibilityException(HttpStatus.FORBIDDEN, "Access denied: You can only review bookings made with your own account.");
        }

        String serviceType = stringVal(body.get("serviceType")).toUpperCase();
        if (!"BUS".equals(serviceType) && !"HOTEL".equals(serviceType)) {
            throw new EligibilityException(HttpStatus.BAD_REQUEST, "Only BUS and HOTEL bookings can be reviewed via booking reference.");
        }

        String status = stringVal(body.get("status")).toUpperCase();
        if (!isConsumedBookingStatus(status, serviceType, body)) {
            throw new EligibilityException(HttpStatus.BAD_REQUEST, "Only completed bus journeys or completed hotel stays can be reviewed.");
        }

        Long serviceId = parseLong(body.get("serviceId"));
        String serviceTitle = stringVal(body.get("serviceTitle"));
        if (serviceTitle.isBlank()) {
            serviceTitle = "BUS".equals(serviceType) ? "Bus Journey" : "Hotel Stay";
        }
        Long busId = "BUS".equals(serviceType) ? resolveBusIdForSchedule(serviceId) : null;

        return new VerifiedBookingSummary(bookingRef.trim(), serviceType, serviceId, serviceTitle, busId);
    }

    private Long resolveBusIdForSchedule(Long scheduleId) {
        if (scheduleId == null || scheduleId <= 0) {
            return null;
        }
        try {
            String url = busServiceUrl + "/api/buses/schedules/" + scheduleId + "/layout";
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    HttpEntity.EMPTY,
                    new ParameterizedTypeReference<>() {}
            );
            Map<String, Object> body = response != null ? response.getBody() : null;
            return body != null ? parseLong(body.get("busId")) : null;
        } catch (Exception ex) {
            log.debug("Could not resolve busId for schedule {} from bus-service: {}", scheduleId, ex.getMessage());
            return null;
        }
    }

    /**
     * Checks whether the authenticated customer has at least one completed/checked-out booking.
     * Falls back to {@code false} if booking-service cannot be reached so overall platform feedback remains available.
     */
    public boolean hasCompletedBooking(Long customerId, String authHeader) {
        if (customerId == null || customerId <= 0) {
            return false;
        }
        String url = bookingServiceUrl + "/api/bookings/customer/" + customerId;
        try {
            HttpHeaders headers = new HttpHeaders();
            if (authHeader != null && !authHeader.isBlank()) {
                headers.set("Authorization", authHeader);
            }
            ResponseEntity<List<Map<String, Object>>> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    new HttpEntity<>(headers),
                    new ParameterizedTypeReference<>() {}
            );
            List<Map<String, Object>> bookings = response != null ? response.getBody() : null;
            if (bookings == null || bookings.isEmpty()) {
                return false;
            }
            for (Map<String, Object> b : bookings) {
                if (b == null) {
                    continue;
                }
                String status = stringVal(b.get("status")).toUpperCase();
                String serviceType = stringVal(b.get("serviceType")).toUpperCase();
                if (isConsumedBookingStatus(status, serviceType, b)) {
                    return true;
                }
            }
            return false;
        } catch (Exception ex) {
            log.warn("Could not verify completed booking badge for customerId {}: {}", customerId, ex.getMessage());
            return false;
        }
    }

    private boolean isConsumedBookingStatus(String status, String serviceType, Map<String, Object> body) {
        if (CONSUMED_STATUSES.contains(status)) {
            return true;
        }
        if (REJECTED_STATUSES.contains(status) || !"CONFIRMED".equals(status)) {
            return false;
        }
        // Secondary time check in case lifecycle status was CONFIRMED right around boundary
        if ("HOTEL".equals(serviceType)) {
            LocalDate checkOutDate = parseLocalDate(body.get("checkOutDate"));
            if (checkOutDate != null) {
                return LocalDate.now(IST_ZONE).isAfter(checkOutDate);
            }
        } else if ("BUS".equals(serviceType)) {
            LocalDateTime arrivalDateTime = parseLocalDateTime(body.get("arrivalDateTime"));
            if (arrivalDateTime != null) {
                return !LocalDateTime.now(IST_ZONE).isBefore(arrivalDateTime);
            }
        }
        return false;
    }

    private static Long parseLong(Object raw) {
        if (raw instanceof Number n) {
            return n.longValue();
        }
        if (raw != null) {
            try {
                return Long.parseLong(raw.toString().trim());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private static String stringVal(Object raw) {
        return raw != null ? raw.toString().trim() : "";
    }

    private static LocalDate parseLocalDate(Object raw) {
        String s = stringVal(raw);
        if (s.length() >= 10) {
            try {
                return LocalDate.parse(s.substring(0, 10));
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    private static LocalDateTime parseLocalDateTime(Object raw) {
        String s = stringVal(raw);
        if (s.isBlank()) {
            return null;
        }
        try {
            return LocalDateTime.parse(s.replace(" ", "T"));
        } catch (Exception ignored) {
            return null;
        }
    }
}
