package com.traveleasy.review.controller;

import com.traveleasy.review.model.Review;
import com.traveleasy.review.repository.ReviewRepository;
import com.traveleasy.review.service.ReviewEligibilityService;
import com.traveleasy.review.service.ReviewSecurityService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
public class ReviewControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ReviewRepository reviewRepository;

    @MockBean
    private ReviewSecurityService securityService;

    @MockBean
    private ReviewEligibilityService eligibilityService;

    private void stubCustomerToken(String token, Long userId, String fullName) {
        when(securityService.validateToken(token)).thenReturn(true);
        when(securityService.extractRole(token)).thenReturn("ROLE_CUSTOMER");
        when(securityService.extractUserId(token)).thenReturn(userId);
        when(securityService.extractFullName(token)).thenReturn(fullName);
    }

    // ==========================================
    // GET /api/reviews/admin/all
    // ==========================================

    @Test
    @DisplayName("GET /api/reviews/admin/all - Without Token returns 401 Unauthorized")
    void getAllReviews_WithoutToken_Returns401() throws Exception {
        mockMvc.perform(get("/api/reviews/admin/all"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authorization Bearer token is required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/all - Invalid Token returns 401 Unauthorized")
    void getAllReviews_InvalidToken_Returns401() throws Exception {
        when(securityService.validateToken("invalid.token")).thenReturn(false);

        mockMvc.perform(get("/api/reviews/admin/all")
                        .header("Authorization", "Bearer invalid.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid or expired authorization token"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/all - As Customer returns 403 Forbidden")
    void getAllReviews_AsCustomer_Returns403() throws Exception {
        when(securityService.validateToken("customer.token")).thenReturn(true);
        when(securityService.extractRole("customer.token")).thenReturn("ROLE_CUSTOMER");

        mockMvc.perform(get("/api/reviews/admin/all")
                        .header("Authorization", "Bearer customer.token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied: Administrator role required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/all - As Bus Operator returns 403 Forbidden")
    void getAllReviews_AsBusOperator_Returns403() throws Exception {
        when(securityService.validateToken("operator.token")).thenReturn(true);
        when(securityService.extractRole("operator.token")).thenReturn("ROLE_BUS_OPERATOR");

        mockMvc.perform(get("/api/reviews/admin/all")
                        .header("Authorization", "Bearer operator.token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied: Administrator role required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/all - As Hotel Manager returns 403 Forbidden")
    void getAllReviews_AsHotelManager_Returns403() throws Exception {
        when(securityService.validateToken("manager.token")).thenReturn(true);
        when(securityService.extractRole("manager.token")).thenReturn("ROLE_HOTEL_MANAGER");

        mockMvc.perform(get("/api/reviews/admin/all")
                        .header("Authorization", "Bearer manager.token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied: Administrator role required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/all - As Admin returns 200 OK")
    void getAllReviews_AsAdmin_Returns200() throws Exception {
        when(securityService.validateToken("admin.token")).thenReturn(true);
        when(securityService.extractRole("admin.token")).thenReturn("ROLE_ADMIN");

        Review r = Review.builder().id(1L).customerName("Rahul V").comment("Great service!").rating(5).build();
        when(reviewRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(r));

        mockMvc.perform(get("/api/reviews/admin/all")
                        .header("Authorization", "Bearer admin.token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].customerName").value("Rahul V"))
                .andExpect(jsonPath("$[0].rating").value(5));
    }

    // ==========================================
    // GET /api/reviews/admin/stats
    // ==========================================

    @Test
    @DisplayName("GET /api/reviews/admin/stats - Without Token returns 401 Unauthorized")
    void getReviewStats_WithoutToken_Returns401() throws Exception {
        mockMvc.perform(get("/api/reviews/admin/stats"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authorization Bearer token is required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/stats - Invalid Token returns 401 Unauthorized")
    void getReviewStats_InvalidToken_Returns401() throws Exception {
        when(securityService.validateToken("invalid.token")).thenReturn(false);

        mockMvc.perform(get("/api/reviews/admin/stats")
                        .header("Authorization", "Bearer invalid.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid or expired authorization token"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/stats - As Customer returns 403 Forbidden")
    void getReviewStats_AsCustomer_Returns403() throws Exception {
        when(securityService.validateToken("customer.token")).thenReturn(true);
        when(securityService.extractRole("customer.token")).thenReturn("ROLE_CUSTOMER");

        mockMvc.perform(get("/api/reviews/admin/stats")
                        .header("Authorization", "Bearer customer.token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied: Administrator role required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/stats - As Bus Operator returns 403 Forbidden")
    void getReviewStats_AsBusOperator_Returns403() throws Exception {
        when(securityService.validateToken("operator.token")).thenReturn(true);
        when(securityService.extractRole("operator.token")).thenReturn("ROLE_BUS_OPERATOR");

        mockMvc.perform(get("/api/reviews/admin/stats")
                        .header("Authorization", "Bearer operator.token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied: Administrator role required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/stats - As Hotel Manager returns 403 Forbidden")
    void getReviewStats_AsHotelManager_Returns403() throws Exception {
        when(securityService.validateToken("manager.token")).thenReturn(true);
        when(securityService.extractRole("manager.token")).thenReturn("ROLE_HOTEL_MANAGER");

        mockMvc.perform(get("/api/reviews/admin/stats")
                        .header("Authorization", "Bearer manager.token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied: Administrator role required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/stats - As Admin returns 200 OK with accurate counts")
    void getReviewStats_AsAdmin_Returns200() throws Exception {
        when(securityService.validateToken("admin.token")).thenReturn(true);
        when(securityService.extractRole("admin.token")).thenReturn("ROLE_ADMIN");
        when(reviewRepository.count()).thenReturn(5L);

        mockMvc.perform(get("/api/reviews/admin/stats")
                        .header("Authorization", "Bearer admin.token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalReviews").value(5))
                .andExpect(jsonPath("$.pendingReviews").value(0))
                .andExpect(jsonPath("$.approvedReviews").value(5))
                .andExpect(jsonPath("$.rejectedReviews").value(0));
    }

    // ==========================================
    // GET /api/reviews/admin/pending
    // ==========================================

    @Test
    @DisplayName("GET /api/reviews/admin/pending - Without Token returns 401 Unauthorized")
    void getPendingReviews_WithoutToken_Returns401() throws Exception {
        mockMvc.perform(get("/api/reviews/admin/pending"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authorization Bearer token is required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/pending - Invalid Token returns 401 Unauthorized")
    void getPendingReviews_InvalidToken_Returns401() throws Exception {
        when(securityService.validateToken("invalid.token")).thenReturn(false);

        mockMvc.perform(get("/api/reviews/admin/pending")
                        .header("Authorization", "Bearer invalid.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid or expired authorization token"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/pending - As Customer returns 403 Forbidden")
    void getPendingReviews_AsCustomer_Returns403() throws Exception {
        when(securityService.validateToken("customer.token")).thenReturn(true);
        when(securityService.extractRole("customer.token")).thenReturn("ROLE_CUSTOMER");

        mockMvc.perform(get("/api/reviews/admin/pending")
                        .header("Authorization", "Bearer customer.token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied: Administrator role required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/pending - As Bus Operator returns 403 Forbidden")
    void getPendingReviews_AsBusOperator_Returns403() throws Exception {
        when(securityService.validateToken("operator.token")).thenReturn(true);
        when(securityService.extractRole("operator.token")).thenReturn("ROLE_BUS_OPERATOR");

        mockMvc.perform(get("/api/reviews/admin/pending")
                        .header("Authorization", "Bearer operator.token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied: Administrator role required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/pending - As Hotel Manager returns 403 Forbidden")
    void getPendingReviews_AsHotelManager_Returns403() throws Exception {
        when(securityService.validateToken("manager.token")).thenReturn(true);
        when(securityService.extractRole("manager.token")).thenReturn("ROLE_HOTEL_MANAGER");

        mockMvc.perform(get("/api/reviews/admin/pending")
                        .header("Authorization", "Bearer manager.token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied: Administrator role required"));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/pending - As Admin returns 200 OK with empty paginated content")
    void getPendingReviews_AsAdmin_Returns200() throws Exception {
        when(securityService.validateToken("admin.token")).thenReturn(true);
        when(securityService.extractRole("admin.token")).thenReturn("ROLE_ADMIN");

        mockMvc.perform(get("/api/reviews/admin/pending?page=0&size=10")
                        .header("Authorization", "Bearer admin.token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.number").value(0));
    }

    @Test
    @DisplayName("GET /api/reviews/admin/pending - Bounded pagination safely handles invalid params")
    void getPendingReviews_BoundedPagination_HandlesSafely() throws Exception {
        when(securityService.validateToken("admin.token")).thenReturn(true);
        when(securityService.extractRole("admin.token")).thenReturn("ROLE_ADMIN");

        // Negative page (-5) clamped to 0, excessive size (500) clamped to 100
        mockMvc.perform(get("/api/reviews/admin/pending?page=-5&size=500")
                        .header("Authorization", "Bearer admin.token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(100))
                .andExpect(jsonPath("$.number").value(0));
    }

    // ==========================================
    // DELETE /api/reviews/{id}
    // ==========================================

    @Test
    @DisplayName("DELETE /api/reviews/{id} - Without Token returns 401 Unauthorized")
    void deleteReview_WithoutToken_Returns401() throws Exception {
        mockMvc.perform(delete("/api/reviews/1"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authorization Bearer token is required"));
    }

    @Test
    @DisplayName("DELETE /api/reviews/{id} - As Customer returns 403 Forbidden")
    void deleteReview_AsCustomer_Returns403() throws Exception {
        when(securityService.validateToken("customer.token")).thenReturn(true);
        when(securityService.extractRole("customer.token")).thenReturn("ROLE_CUSTOMER");

        mockMvc.perform(delete("/api/reviews/1")
                        .header("Authorization", "Bearer customer.token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied: Administrator role required"));
    }

    @Test
    @DisplayName("DELETE /api/reviews/{id} - As Admin deletes review and returns 200 OK")
    void deleteReview_AsAdmin_Returns200() throws Exception {
        when(securityService.validateToken("admin.token")).thenReturn(true);
        when(securityService.extractRole("admin.token")).thenReturn("ROLE_ADMIN");

        Review r = Review.builder().id(1L).customerName("Rahul V").comment("Spam").rating(1).build();
        when(reviewRepository.findById(1L)).thenReturn(Optional.of(r));
        doNothing().when(reviewRepository).delete(r);

        mockMvc.perform(delete("/api/reviews/1")
                        .header("Authorization", "Bearer admin.token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Review deleted by moderator"));
        verify(reviewRepository, times(1)).delete(r);
    }

    // ==========================================
    // Public / Authenticated Traveller Workflows
    // ==========================================

    @Test
    @DisplayName("POST /api/reviews - Unauthenticated guest returns 401 Unauthorized")
    void submitReview_Guest_Returns401() throws Exception {
        mockMvc.perform(post("/api/reviews")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"serviceType\":\"PLATFORM\",\"rating\":5,\"comment\":\"Great!\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("POST /api/reviews - Partner role returns 403 Forbidden")
    void submitReview_BusOperator_Returns403() throws Exception {
        when(securityService.validateToken("operator.token")).thenReturn(true);
        when(securityService.extractRole("operator.token")).thenReturn("ROLE_BUS_OPERATOR");

        mockMvc.perform(post("/api/reviews")
                        .header("Authorization", "Bearer operator.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"serviceType\":\"PLATFORM\",\"rating\":5,\"comment\":\"Great!\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Access denied: Only verified traveller accounts can submit or manage reviews."));
    }

    @Test
    @DisplayName("POST /api/reviews - Authenticated customer submits completed BUS booking review (returns 201 Created)")
    void submitReview_Customer_Returns201() throws Exception {
        stubCustomerToken("cust.token", 12L, "Sneha");
        when(eligibilityService.verifyCompletedBooking("BKG-BUS-10", 12L, "Bearer cust.token"))
                .thenReturn(new ReviewEligibilityService.VerifiedBookingSummary("BKG-BUS-10", "BUS", 10L, "GSR Travels (Hyd to Blr)"));

        Review saved = Review.builder()
                .id(1L)
                .bookingRef("BKG-BUS-10")
                .customerId(12L)
                .customerName("Sneha")
                .serviceType("BUS")
                .serviceId(10L)
                .serviceTitle("GSR Travels (Hyd to Blr)")
                .verifiedTrip(true)
                .rating(4)
                .comment("Nice")
                .build();
        when(reviewRepository.save(any(Review.class))).thenReturn(saved);

        mockMvc.perform(post("/api/reviews")
                        .header("Authorization", "Bearer cust.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookingRef\":\"BKG-BUS-10\",\"serviceType\":\"BUS\",\"serviceId\":10,\"rating\":4,\"comment\":\"Nice\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.verifiedTrip").value(true))
                .andExpect(jsonPath("$.customerName").value("Sneha"));
    }

    @Test
    @DisplayName("POST /api/reviews - Rejects non-completed or cancelled booking from eligibility check (returns 400)")
    void submitReview_UncompletedBooking_Returns400() throws Exception {
        stubCustomerToken("cust.token", 12L, "Sneha");
        when(eligibilityService.verifyCompletedBooking("BKG-CANCELLED", 12L, "Bearer cust.token"))
                .thenThrow(new ReviewEligibilityService.EligibilityException(
                        HttpStatus.BAD_REQUEST, "Only completed bus journeys or completed hotel stays can be reviewed."));

        mockMvc.perform(post("/api/reviews")
                        .header("Authorization", "Bearer cust.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookingRef\":\"BKG-CANCELLED\",\"serviceType\":\"BUS\",\"serviceId\":10,\"rating\":5,\"comment\":\"Test\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only completed bus journeys or completed hotel stays can be reviewed."));
    }

    @Test
    @DisplayName("POST /api/reviews - Authenticated customer submits PLATFORM feedback with verifiedTrip flag")
    void submitReview_PlatformFeedback_Returns201() throws Exception {
        stubCustomerToken("cust.token", 12L, "Sneha");
        when(reviewRepository.findFirstByCustomerIdAndServiceTypeIgnoreCaseOrderByCreatedAtDesc(12L, "PLATFORM"))
                .thenReturn(Optional.empty());
        when(eligibilityService.hasCompletedBooking(12L, "Bearer cust.token")).thenReturn(true);

        Review saved = Review.builder()
                .id(21L)
                .customerId(12L)
                .customerName("Sneha")
                .serviceType("PLATFORM")
                .serviceTitle("TravelEasy Platform")
                .experienceCategory("BOOKING_FLOW")
                .verifiedTrip(true)
                .rating(5)
                .comment("Very fast checkout flow!")
                .build();
        when(reviewRepository.save(any(Review.class))).thenReturn(saved);

        mockMvc.perform(post("/api/reviews")
                        .header("Authorization", "Bearer cust.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"serviceType\":\"PLATFORM\",\"experienceCategory\":\"BOOKING_FLOW\",\"rating\":5,\"comment\":\"Very fast checkout flow!\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.serviceType").value("PLATFORM"))
                .andExpect(jsonPath("$.experienceCategory").value("BOOKING_FLOW"))
                .andExpect(jsonPath("$.verifiedTrip").value(true));
    }

    @Test
    @DisplayName("POST /api/reviews - Duplicate PLATFORM feedback for same customer returns 409 Conflict")
    void submitReview_DuplicatePlatform_Returns409() throws Exception {
        stubCustomerToken("cust.token", 12L, "Sneha");
        when(reviewRepository.findFirstByCustomerIdAndServiceTypeIgnoreCaseOrderByCreatedAtDesc(12L, "PLATFORM"))
                .thenReturn(Optional.of(Review.builder().id(21L).customerId(12L).serviceType("PLATFORM").build()));

        mockMvc.perform(post("/api/reviews")
                        .header("Authorization", "Bearer cust.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"serviceType\":\"PLATFORM\",\"rating\":4,\"comment\":\"Second attempt\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.existingReviewId").value(21));
    }

    @Test
    @DisplayName("PUT /api/reviews/{id} - Customer updates own review (returns 200 OK)")
    void updateReview_Owner_Returns200() throws Exception {
        stubCustomerToken("cust.token", 12L, "Sneha");
        Review existing = Review.builder()
                .id(21L)
                .customerId(12L)
                .customerName("Sneha")
                .serviceType("PLATFORM")
                .experienceCategory("OVERALL")
                .verifiedTrip(false)
                .rating(4)
                .comment("Good app")
                .build();
        when(reviewRepository.findById(21L)).thenReturn(Optional.of(existing));
        when(eligibilityService.hasCompletedBooking(12L, "Bearer cust.token")).thenReturn(true);
        when(reviewRepository.save(any(Review.class))).thenAnswer(inv -> inv.getArgument(0));

        mockMvc.perform(put("/api/reviews/21")
                        .header("Authorization", "Bearer cust.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rating\":5,\"experienceCategory\":\"UX\",\"comment\":\"Even better after update!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating").value(5))
                .andExpect(jsonPath("$.experienceCategory").value("UX"))
                .andExpect(jsonPath("$.verifiedTrip").value(true))
                .andExpect(jsonPath("$.comment").value("Even better after update!"));
    }

    @Test
    @DisplayName("PUT /api/reviews/{id} - Customer cannot edit another customer's review (returns 403 Forbidden)")
    void updateReview_DifferentCustomer_Returns403() throws Exception {
        stubCustomerToken("other.token", 99L, "Other");
        Review existing = Review.builder().id(21L).customerId(12L).serviceType("BUS").rating(4).comment("Old").build();
        when(reviewRepository.findById(21L)).thenReturn(Optional.of(existing));

        mockMvc.perform(put("/api/reviews/21")
                        .header("Authorization", "Bearer other.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rating\":1,\"comment\":\"Tampered\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("GET /api/reviews/service/{type}/{id} - Public endpoint returns sanitized reviews without PII (returns 200 OK)")
    void getServiceReviews_Public_Returns200() throws Exception {
        Review r = Review.builder()
                .id(1L)
                .bookingRef("BK-PRIVATE-REF")
                .customerId(88L)
                .serviceType("BUS")
                .serviceId(10L)
                .customerName("  Sneha  ")
                .rating(4)
                .comment("Nice")
                .build();
        when(reviewRepository.findByServiceTypeAndServiceIdOrderByCreatedAtDesc("BUS", 10L)).thenReturn(List.of(r));

        mockMvc.perform(get("/api/reviews/service/bus/10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].serviceId").value(10))
                .andExpect(jsonPath("$[0].customerName").value("Sneha"))
                .andExpect(jsonPath("$[0].verifiedTrip").value(true))
                .andExpect(jsonPath("$[0].bookingRef").doesNotExist())
                .andExpect(jsonPath("$[0].customerId").doesNotExist());
    }

    @Test
    @DisplayName("POST /api/reviews/service/BUS/batch-summary - Aggregates ratings per busId across schedules without synthetic values")
    void getBusBatchRatingSummary_AggregatesAcrossSchedules() throws Exception {
        Review legacyScheduleReview = Review.builder()
                .id(6L)
                .bookingRef("BK-BUS-OLD")
                .serviceType("BUS")
                .serviceId(3442L)
                .rating(4)
                .comment("Good ride")
                .build();
        Review busTaggedReview = Review.builder()
                .id(7L)
                .bookingRef("BK-BUS-NEW")
                .serviceType("BUS")
                .serviceId(3450L)
                .busId(3746L)
                .rating(5)
                .comment("Great suspension")
                .build();

        when(reviewRepository.findBusReviewsForTargets(anyList(), anyList()))
                .thenReturn(List.of(legacyScheduleReview, busTaggedReview));

        mockMvc.perform(post("/api/reviews/service/BUS/batch-summary")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[{\"busId\":3746,\"scheduleIds\":[3442,3450]},{\"busId\":999,\"scheduleIds\":[9991]}]"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.3746.averageRating").value(4.5))
                .andExpect(jsonPath("$.3746.reviewCount").value(2))
                .andExpect(jsonPath("$.999").doesNotExist());
    }

    @Test
    @DisplayName("POST /api/reviews/service/HOTEL/batch-summary - Aggregates ratings per hotelId and omits unreviewed hotels")
    void getHotelBatchRatingSummary_AggregatesPerHotelId() throws Exception {
        Review r1 = Review.builder()
                .id(11L)
                .bookingRef("HTL-BKG-1")
                .serviceType("HOTEL")
                .serviceId(4L)
                .rating(4)
                .comment("Great stay")
                .build();
        Review r2 = Review.builder()
                .id(12L)
                .bookingRef("HTL-BKG-2")
                .serviceType("HOTEL")
                .serviceId(4L)
                .rating(5)
                .comment("Lovely staff")
                .build();

        when(reviewRepository.findHotelReviewsForBatch(List.of(4L, 99L)))
                .thenReturn(List.of(r1, r2));

        mockMvc.perform(post("/api/reviews/service/HOTEL/batch-summary")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[4, 99]"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.4.averageRating").value(4.5))
                .andExpect(jsonPath("$.4.reviewCount").value(2))
                .andExpect(jsonPath("$.99").doesNotExist());
    }

    @Test
    @DisplayName("POST /api/reviews/service/HOTEL/by-hotels - Returns sanitized reviews across multiple partner hotels")
    void getHotelReviewsByIds_ReturnsSanitizedMultiHotelList() throws Exception {
        Review h1Review = Review.builder()
                .id(31L)
                .bookingRef("HTL-BKG-SECRET-1")
                .customerId(15L)
                .customerName("Ananya Rao")
                .serviceType("HOTEL")
                .serviceId(4L)
                .serviceTitle("GSR Grand Premium")
                .verifiedTrip(true)
                .rating(5)
                .comment("Spotless rooms")
                .build();
        Review h2Review = Review.builder()
                .id(32L)
                .bookingRef("HTL-BKG-SECRET-2")
                .customerId(16L)
                .customerName("Karthik N")
                .serviceType("HOTEL")
                .serviceId(9L)
                .serviceTitle("Seaside Retreat")
                .verifiedTrip(true)
                .rating(4)
                .comment("Great breakfast")
                .build();

        when(reviewRepository.findHotelReviewsForBatch(List.of(4L, 9L)))
                .thenReturn(List.of(h1Review, h2Review));

        mockMvc.perform(post("/api/reviews/service/HOTEL/by-hotels")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[4, 9, 4]"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].serviceId").value(4))
                .andExpect(jsonPath("$[0].customerName").value("Ananya Rao"))
                .andExpect(jsonPath("$[0].verifiedTrip").value(true))
                .andExpect(jsonPath("$[0].bookingRef").doesNotExist())
                .andExpect(jsonPath("$[0].customerId").doesNotExist())
                .andExpect(jsonPath("$[1].serviceId").value(9))
                .andExpect(jsonPath("$[1].customerName").value("Karthik N"))
                .andExpect(jsonPath("$[1].bookingRef").doesNotExist())
                .andExpect(jsonPath("$[1].customerId").doesNotExist());
    }

    @Test
    @DisplayName("POST /api/reviews/service/BUS/by-targets - Returns sanitized bus reviews for busId and scheduleIds")
    void getBusReviewsByTargets_ReturnsSanitizedList() throws Exception {
        Review r = Review.builder()
                .id(6L)
                .bookingRef("BK-BUS-SECRET")
                .customerId(8L)
                .customerName("Sravan Reddy G")
                .serviceType("BUS")
                .serviceId(3442L)
                .serviceTitle("GSR Travels (Kadapa to Vijayawada)")
                .verifiedTrip(true)
                .rating(4)
                .comment("Comfortable berth")
                .build();

        when(reviewRepository.findBusReviewsForTargets(List.of(3746L), List.of(3442L, 3450L)))
                .thenReturn(List.of(r));

        mockMvc.perform(post("/api/reviews/service/BUS/by-targets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"busId\":3746,\"scheduleIds\":[3442,3450]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].customerName").value("Sravan Reddy G"))
                .andExpect(jsonPath("$[0].verifiedTrip").value(true))
                .andExpect(jsonPath("$[0].rating").value(4))
                .andExpect(jsonPath("$[0].bookingRef").doesNotExist())
                .andExpect(jsonPath("$[0].customerId").doesNotExist());
    }

    @Test
    @DisplayName("POST /api/reviews/service/BUS/by-targets-batch - Aggregates multi-bus reviews and resolves legacy busId without PII")
    void getBusReviewsByTargetsBatch_AggregatesFleetAndResolvesLegacyBusId() throws Exception {
        Review directBusReview = Review.builder()
                .id(41L)
                .bookingRef("BK-BUS-SECRET-1")
                .customerId(12L)
                .customerName("Sravan Reddy G")
                .serviceType("BUS")
                .serviceId(5001L)
                .busId(3746L)
                .serviceTitle("GSR Travels")
                .verifiedTrip(true)
                .rating(5)
                .comment("Very smooth ride")
                .build();
        Review legacyScheduleOnlyReview = Review.builder()
                .id(42L)
                .bookingRef("BK-BUS-SECRET-2")
                .customerId(13L)
                .customerName("Priya K")
                .serviceType("BUS")
                .serviceId(6002L)
                .busId(null)
                .serviceTitle("Reddy Express")
                .verifiedTrip(true)
                .rating(4)
                .comment("Punctual bus")
                .build();

        when(reviewRepository.findBusReviewsForTargets(anyList(), anyList()))
                .thenReturn(List.of(directBusReview, legacyScheduleOnlyReview));

        mockMvc.perform(post("/api/reviews/service/BUS/by-targets-batch")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[{\"busId\":3746,\"scheduleIds\":[5001]},{\"busId\":4100,\"scheduleIds\":[6002]}]"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].busId").value(3746))
                .andExpect(jsonPath("$[0].customerName").value("Sravan Reddy G"))
                .andExpect(jsonPath("$[0].bookingRef").doesNotExist())
                .andExpect(jsonPath("$[0].customerId").doesNotExist())
                .andExpect(jsonPath("$[1].busId").value(4100))
                .andExpect(jsonPath("$[1].customerName").value("Priya K"))
                .andExpect(jsonPath("$[1].bookingRef").doesNotExist())
                .andExpect(jsonPath("$[1].customerId").doesNotExist());
    }

    @Test
    @DisplayName("GET /api/reviews/public/featured - Public endpoint returns sanitized featured reviews")
    void getFeaturedReviews_Public_ReturnsSanitizedDtos() throws Exception {
        Review r = Review.builder()
                .id(7L)
                .bookingRef("BK-SECRET-1")
                .customerId(99L)
                .customerName("  Ananya Rao  ")
                .serviceType("HOTEL")
                .serviceId(5L)
                .rating(5)
                .comment("Spotless rooms and smooth check-in.")
                .build();
        when(reviewRepository.findFeaturedReviews(eq(4), any(Pageable.class))).thenReturn(List.of(r));

        mockMvc.perform(get("/api/reviews/public/featured?limit=9"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(7))
                .andExpect(jsonPath("$[0].customerName").value("Ananya Rao"))
                .andExpect(jsonPath("$[0].serviceType").value("HOTEL"))
                .andExpect(jsonPath("$[0].verifiedTrip").value(true))
                .andExpect(jsonPath("$[0].rating").value(5))
                .andExpect(jsonPath("$[0].comment").value("Spotless rooms and smooth check-in."))
                .andExpect(jsonPath("$[0].bookingRef").doesNotExist())
                .andExpect(jsonPath("$[0].customerId").doesNotExist());

        verify(reviewRepository).findFeaturedReviews(4, PageRequest.of(0, 9));
    }

    @Test
    @DisplayName("GET /api/reviews/public/featured - Bounds excessive or invalid limit parameter")
    void getFeaturedReviews_BoundsLimit() throws Exception {
        when(reviewRepository.findFeaturedReviews(eq(4), any(Pageable.class))).thenReturn(List.of());

        mockMvc.perform(get("/api/reviews/public/featured?limit=200"))
                .andExpect(status().isOk());

        verify(reviewRepository).findFeaturedReviews(4, PageRequest.of(0, 20));
    }

    @Test
    @DisplayName("POST /api/reviews - Invalid rating returns 400 Bad Request")
    void submitReview_InvalidRating_Returns400() throws Exception {
        stubCustomerToken("cust.token", 12L, "Sneha");

        mockMvc.perform(post("/api/reviews")
                        .header("Authorization", "Bearer cust.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookingRef\":\"BKG-101\",\"serviceType\":\"BUS\",\"serviceId\":10,\"rating\":6,\"comment\":\"Great trip\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Rating must be between 1 and 5 stars."));
    }

    @Test
    @DisplayName("POST /api/reviews - Blank comment returns 400 Bad Request")
    void submitReview_BlankComment_Returns400() throws Exception {
        stubCustomerToken("cust.token", 12L, "Sneha");

        mockMvc.perform(post("/api/reviews")
                        .header("Authorization", "Bearer cust.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookingRef\":\"BKG-101\",\"serviceType\":\"HOTEL\",\"serviceId\":5,\"rating\":5,\"comment\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Please enter review feedback (1 to 1000 characters)."));
    }

    @Test
    @DisplayName("POST /api/reviews - Duplicate bookingRef returns 409 Conflict")
    void submitReview_DuplicateBookingRef_Returns409() throws Exception {
        stubCustomerToken("cust.token", 12L, "Sneha");
        when(reviewRepository.existsByBookingRefIgnoreCase("BKG-101")).thenReturn(true);

        mockMvc.perform(post("/api/reviews")
                        .header("Authorization", "Bearer cust.token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookingRef\":\"BKG-101\",\"serviceType\":\"BUS\",\"serviceId\":10,\"rating\":5,\"comment\":\"Smooth ride!\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("A review has already been submitted for this booking."));
    }

    @Test
    @DisplayName("GET /api/reviews/customer/{customerId} - Owner returns 200 OK; cross-customer returns 403 Forbidden")
    void getCustomerReviews_OwnershipEnforced() throws Exception {
        stubCustomerToken("cust.token", 12L, "Sneha");
        Review r = Review.builder().id(9L).bookingRef("BKG-101").customerId(12L).rating(5).comment("Awesome").build();
        when(reviewRepository.findByCustomerIdOrderByCreatedAtDesc(12L)).thenReturn(List.of(r));

        mockMvc.perform(get("/api/reviews/customer/12")
                        .header("Authorization", "Bearer cust.token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].bookingRef").value("BKG-101"));

        mockMvc.perform(get("/api/reviews/customer/99")
                        .header("Authorization", "Bearer cust.token"))
                .andExpect(status().isForbidden());
    }
}
