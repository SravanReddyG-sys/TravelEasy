package com.traveleasy.review.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class ReviewEligibilityServiceTest {

    @Mock
    private RestTemplate restTemplate;

    private ReviewEligibilityService eligibilityService;

    @BeforeEach
    void setUp() {
        eligibilityService = new ReviewEligibilityService(restTemplate);
        ReflectionTestUtils.setField(eligibilityService, "bookingServiceUrl", "http://localhost:8084");
    }

    @Test
    @DisplayName("verifyCompletedBooking succeeds for COMPLETED booking owned by caller")
    void verifyCompletedBooking_CompletedOwner_Success() {
        Map<String, Object> body = Map.of(
                "bookingRef", "BKG-101",
                "customerId", 8,
                "serviceType", "BUS",
                "serviceId", 3442,
                "serviceTitle", "GSR Travels (Kadapa to Vijayawada)",
                "status", "COMPLETED"
        );
        when(restTemplate.exchange(
                eq("http://localhost:8084/api/bookings/ref/BKG-101"),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(ResponseEntity.ok(body));

        ReviewEligibilityService.VerifiedBookingSummary res =
                eligibilityService.verifyCompletedBooking("BKG-101", 8L, "Bearer tok");

        assertEquals("BKG-101", res.getBookingRef());
        assertEquals("BUS", res.getServiceType());
        assertEquals(3442L, res.getServiceId());
        assertEquals("GSR Travels (Kadapa to Vijayawada)", res.getServiceTitle());
    }

    @Test
    @DisplayName("verifyCompletedBooking rejects another user's booking with 403")
    void verifyCompletedBooking_OtherCustomer_ThrowsForbidden() {
        Map<String, Object> body = Map.of(
                "bookingRef", "BKG-102",
                "customerId", 99,
                "serviceType", "HOTEL",
                "serviceId", 1131,
                "status", "COMPLETED"
        );
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(ResponseEntity.ok(body));

        ReviewEligibilityService.EligibilityException ex = assertThrows(
                ReviewEligibilityService.EligibilityException.class,
                () -> eligibilityService.verifyCompletedBooking("BKG-102", 8L, "Bearer tok")
        );
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }

    @Test
    @DisplayName("verifyCompletedBooking rejects CANCELLED or future CONFIRMED booking with 400")
    void verifyCompletedBooking_CancelledOrFuture_ThrowsBadRequest() {
        Map<String, Object> cancelled = Map.of(
                "bookingRef", "BKG-103",
                "customerId", 8,
                "serviceType", "HOTEL",
                "serviceId", 1131,
                "status", "CANCELLED"
        );
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(ResponseEntity.ok(cancelled));

        ReviewEligibilityService.EligibilityException ex = assertThrows(
                ReviewEligibilityService.EligibilityException.class,
                () -> eligibilityService.verifyCompletedBooking("BKG-103", 8L, "Bearer tok")
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
    }

    @Test
    @DisplayName("hasCompletedBooking returns true when customer has CHECKED_OUT or COMPLETED booking")
    void hasCompletedBooking_ReturnsTrueWhenCompletedExists() {
        List<Map<String, Object>> bookings = List.of(
                Map.of("serviceType", "BUS", "status", "CANCELLED"),
                Map.of("serviceType", "HOTEL", "status", "CHECKED_OUT")
        );
        when(restTemplate.exchange(
                eq("http://localhost:8084/api/bookings/customer/8"),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(ResponseEntity.ok(bookings));

        assertTrue(eligibilityService.hasCompletedBooking(8L, "Bearer tok"));
    }
}
