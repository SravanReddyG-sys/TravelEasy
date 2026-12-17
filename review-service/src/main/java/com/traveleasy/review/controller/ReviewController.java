package com.traveleasy.review.controller;

import com.traveleasy.review.dto.BusReviewTargetsRequest;
import com.traveleasy.review.dto.FeaturedReviewResponse;
import com.traveleasy.review.dto.PendingReviewResponse;
import com.traveleasy.review.dto.ReviewStatsResponse;
import com.traveleasy.review.dto.ServiceRatingSummaryResponse;
import com.traveleasy.review.dto.ServiceReviewResponse;
import com.traveleasy.review.model.Review;
import com.traveleasy.review.repository.ReviewRepository;
import com.traveleasy.review.service.ReviewEligibilityService;
import com.traveleasy.review.service.ReviewSecurityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Slf4j
@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private static final Set<String> SUPPORTED_SERVICE_TYPES = Set.of("BUS", "HOTEL", "PLATFORM");
    private static final Set<String> SUPPORTED_PLATFORM_CATEGORIES = Set.of(
            "OVERALL", "BOOKING_FLOW", "PAYMENTS", "CUSTOMER_SUPPORT", "UX"
    );

    private final ReviewRepository reviewRepository;
    private final ReviewSecurityService securityService;
    private final ReviewEligibilityService eligibilityService;

    private record CustomerIdentity(Long userId, String fullName) {}

    /**
     * Helper to validate administrator credentials from Authorization Bearer token.
     * Returns null if authorized as ROLE_ADMIN, or an appropriate 401/403 ResponseEntity.
     */
    private ResponseEntity<?> validateAdminAuth(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authorization Bearer token is required"));
        }
        String token = authHeader.substring(7).trim();
        if (!securityService.validateToken(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid or expired authorization token"));
        }
        try {
            String role = securityService.extractRole(token);
            if (!"ROLE_ADMIN".equalsIgnoreCase(role) && !"ADMIN".equalsIgnoreCase(role)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Access denied: Administrator role required"));
            }
        } catch (Exception ex) {
            log.warn("Token parsing error during review admin authorization: {}", ex.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Malformed authorization token"));
        }
        return null;
    }

    private ResponseEntity<?> validateTokenOnly(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authorization Bearer token is required"));
        }
        String token = authHeader.substring(7).trim();
        if (!securityService.validateToken(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid or expired authorization token"));
        }
        return null;
    }

    private CustomerIdentity extractCustomerIdentityOrNull(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return null;
        }
        String token = authHeader.substring(7).trim();
        Long userId = securityService.extractUserId(token);
        String fullName = securityService.extractFullName(token);
        return new CustomerIdentity(userId, fullName);
    }

    private ResponseEntity<?> validateCustomerAuth(String authHeader) {
        ResponseEntity<?> tokenErr = validateTokenOnly(authHeader);
        if (tokenErr != null) {
            return tokenErr;
        }
        String token = authHeader.substring(7).trim();
        try {
            String role = securityService.extractRole(token);
            if (!"ROLE_CUSTOMER".equalsIgnoreCase(role) && !"CUSTOMER".equalsIgnoreCase(role)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Access denied: Only verified traveller accounts can submit or manage reviews."));
            }
            Long userId = securityService.extractUserId(token);
            if (userId == null || userId <= 0) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "Authenticated traveller ID claim is missing or invalid."));
            }
        } catch (Exception ex) {
            log.warn("Token parsing error during customer review authorization: {}", ex.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Malformed authorization token"));
        }
        return null;
    }

    private static String normalizePlatformCategory(String rawCategory) {
        if (rawCategory == null || rawCategory.isBlank()) {
            return "OVERALL";
        }
        String upper = rawCategory.trim().toUpperCase();
        return SUPPORTED_PLATFORM_CATEGORIES.contains(upper) ? upper : null;
    }

    /**
     * Authenticated Traveller endpoint to submit a completed BUS/HOTEL booking review
     * or overall TravelEasy PLATFORM feedback.
     */
    @PostMapping
    public ResponseEntity<?> submitReview(
            @RequestBody(required = false) Review review,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        ResponseEntity<?> authError = validateCustomerAuth(authHeader);
        if (authError != null) {
            return authError;
        }
        if (review == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Review payload is required."));
        }
        Integer rating = review.getRating();
        if (rating == null || rating < 1 || rating > 5) {
            return ResponseEntity.badRequest().body(Map.of("message", "Rating must be between 1 and 5 stars."));
        }
        String comment = review.getComment() != null ? review.getComment().trim() : "";
        if (comment.isEmpty() || comment.length() > 1000) {
            return ResponseEntity.badRequest().body(Map.of("message", "Please enter review feedback (1 to 1000 characters)."));
        }

        CustomerIdentity caller = extractCustomerIdentityOrNull(authHeader);
        Long callerUserId = caller != null ? caller.userId() : null;
        if (callerUserId == null || callerUserId <= 0) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authenticated traveller ID is required."));
        }

        String requestedType = review.getServiceType() != null ? review.getServiceType().trim().toUpperCase() : "";
        String normalizedBookingRef = review.getBookingRef() != null ? review.getBookingRef().trim() : "";
        if (requestedType.isEmpty() && normalizedBookingRef.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Service type (BUS, HOTEL, or PLATFORM) is required."));
        }
        if (!requestedType.isEmpty() && !SUPPORTED_SERVICE_TYPES.contains(requestedType)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Unsupported review serviceType. Allowed values: BUS, HOTEL, PLATFORM."));
        }

        Review toSave = new Review();
        toSave.setRating(rating);
        toSave.setComment(comment);
        toSave.setCustomerId(callerUserId);

        String resolvedName = caller.fullName() != null && !caller.fullName().isBlank()
                ? caller.fullName()
                : (review.getCustomerName() != null && !review.getCustomerName().isBlank()
                        ? review.getCustomerName().trim()
                        : "TravelEasy Traveller");
        toSave.setCustomerName(resolvedName);
        toSave.setCreatedAt(LocalDateTime.now());
        toSave.setUpdatedAt(null);

        if ("PLATFORM".equals(requestedType)) {
            String category = normalizePlatformCategory(review.getExperienceCategory());
            if (category == null) {
                return ResponseEntity.badRequest().body(Map.of(
                        "message", "Invalid experience category. Allowed values: OVERALL, BOOKING_FLOW, PAYMENTS, CUSTOMER_SUPPORT, UX."
                ));
            }
            Optional<Review> existingPlatform = reviewRepository
                    .findFirstByCustomerIdAndServiceTypeIgnoreCaseOrderByCreatedAtDesc(callerUserId, "PLATFORM");
            if (existingPlatform.isPresent()) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                        "message", "You have already submitted TravelEasy platform feedback. You can edit your existing feedback anytime.",
                        "existingReviewId", existingPlatform.get().getId()
                ));
            }

            boolean verifiedTrip = eligibilityService.hasCompletedBooking(callerUserId, authHeader);
            toSave.setBookingRef(null);
            toSave.setServiceType("PLATFORM");
            toSave.setServiceId(null);
            toSave.setServiceTitle("TravelEasy Platform");
            toSave.setExperienceCategory(category);
            toSave.setVerifiedTrip(verifiedTrip);
        } else {
            if (normalizedBookingRef.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "message", "A completed booking reference is required to review a bus journey or hotel stay."
                ));
            }
            if (reviewRepository.existsByBookingRefIgnoreCase(normalizedBookingRef)) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("message", "A review has already been submitted for this booking."));
            }

            ReviewEligibilityService.VerifiedBookingSummary verifiedBooking;
            try {
                verifiedBooking = eligibilityService.verifyCompletedBooking(normalizedBookingRef, callerUserId, authHeader);
            } catch (ReviewEligibilityService.EligibilityException ex) {
                return ResponseEntity.status(ex.getStatus()).body(Map.of("message", ex.getMessage()));
            }

            if (!requestedType.isEmpty() && !requestedType.equalsIgnoreCase(verifiedBooking.getServiceType())) {
                return ResponseEntity.badRequest().body(Map.of(
                        "message", "Booking reference does not match the requested service type."
                ));
            }

            toSave.setBookingRef(verifiedBooking.getBookingRef());
            toSave.setServiceType(verifiedBooking.getServiceType());
            toSave.setServiceId(verifiedBooking.getServiceId());
            toSave.setBusId(verifiedBooking.getBusId());
            String submittedTitle = review.getServiceTitle() != null && !review.getServiceTitle().isBlank()
                    ? review.getServiceTitle().trim()
                    : verifiedBooking.getServiceTitle();
            toSave.setServiceTitle(submittedTitle);
            toSave.setExperienceCategory(null);
            toSave.setVerifiedTrip(true);
        }

        Review saved = reviewRepository.save(toSave);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    /**
     * Authenticated Traveller endpoint to edit their own BUS, HOTEL, or PLATFORM review.
     */
    @PutMapping("/{id}")
    public ResponseEntity<?> updateReview(
            @PathVariable Long id,
            @RequestBody(required = false) Review updateRequest,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        ResponseEntity<?> authError = validateCustomerAuth(authHeader);
        if (authError != null) {
            return authError;
        }
        if (updateRequest == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Updated review payload is required."));
        }
        Integer rating = updateRequest.getRating();
        if (rating == null || rating < 1 || rating > 5) {
            return ResponseEntity.badRequest().body(Map.of("message", "Rating must be between 1 and 5 stars."));
        }
        String comment = updateRequest.getComment() != null ? updateRequest.getComment().trim() : "";
        if (comment.isEmpty() || comment.length() > 1000) {
            return ResponseEntity.badRequest().body(Map.of("message", "Please enter review feedback (1 to 1000 characters)."));
        }

        CustomerIdentity caller = extractCustomerIdentityOrNull(authHeader);
        Long callerUserId = caller != null ? caller.userId() : null;

        Optional<Review> existingOpt = reviewRepository.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Review existing = existingOpt.get();
        if (callerUserId == null || !callerUserId.equals(existing.getCustomerId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Access denied: You can only edit reviews submitted by your own account."));
        }

        existing.setRating(rating);
        existing.setComment(comment);
        existing.setUpdatedAt(LocalDateTime.now());

        if ("PLATFORM".equalsIgnoreCase(existing.getServiceType())) {
            if (updateRequest.getExperienceCategory() != null && !updateRequest.getExperienceCategory().isBlank()) {
                String category = normalizePlatformCategory(updateRequest.getExperienceCategory());
                if (category == null) {
                    return ResponseEntity.badRequest().body(Map.of(
                            "message", "Invalid experience category. Allowed values: OVERALL, BOOKING_FLOW, PAYMENTS, CUSTOMER_SUPPORT, UX."
                    ));
                }
                existing.setExperienceCategory(category);
            } else if (existing.getExperienceCategory() == null || existing.getExperienceCategory().isBlank()) {
                existing.setExperienceCategory("OVERALL");
            }
            if (!Boolean.TRUE.equals(existing.getVerifiedTrip())
                    && eligibilityService.hasCompletedBooking(callerUserId, authHeader)) {
                existing.setVerifiedTrip(true);
            }
        }

        Review saved = reviewRepository.save(existing);
        return ResponseEntity.ok(saved);
    }

    /**
     * Authenticated Traveller endpoint returning the signed-in traveller's own reviews.
     */
    @GetMapping("/my")
    public ResponseEntity<?> getMyReviews(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        ResponseEntity<?> authError = validateCustomerAuth(authHeader);
        if (authError != null) {
            return authError;
        }
        CustomerIdentity caller = extractCustomerIdentityOrNull(authHeader);
        return ResponseEntity.ok(reviewRepository.findByCustomerIdOrderByCreatedAtDesc(caller.userId()));
    }

    /**
     * Authenticated Customer/Admin endpoint returning reviews submitted by a given customer ID.
     */
    @GetMapping("/customer/{customerId}")
    public ResponseEntity<?> getCustomerReviews(
            @PathVariable Long customerId,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        ResponseEntity<?> tokenErr = validateTokenOnly(authHeader);
        if (tokenErr != null) {
            return tokenErr;
        }
        String token = authHeader.substring(7).trim();
        String role = securityService.extractRole(token);
        Long callerUserId = securityService.extractUserId(token);
        boolean isAdmin = "ROLE_ADMIN".equalsIgnoreCase(role) || "ADMIN".equalsIgnoreCase(role);

        if (!isAdmin && (callerUserId == null || !callerUserId.equals(customerId))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Access denied: Cannot view another customer's review history."));
        }
        if (customerId == null || customerId <= 0) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        return ResponseEntity.ok(reviewRepository.findByCustomerIdOrderByCreatedAtDesc(customerId));
    }

    private ServiceReviewResponse mapToServiceReviewResponse(Review r) {
        return ServiceReviewResponse.builder()
                .id(r.getId())
                .customerName(r.getCustomerName() != null && !r.getCustomerName().isBlank()
                        ? r.getCustomerName().trim()
                        : "TravelEasy Traveller")
                .serviceType(r.getServiceType())
                .serviceId(r.getServiceId())
                .busId(r.getBusId())
                .serviceTitle(r.getServiceTitle())
                .verifiedTrip(r.getVerifiedTrip() != null
                        ? r.getVerifiedTrip()
                        : (r.getBookingRef() != null && !r.getBookingRef().isBlank()))
                .rating(r.getRating())
                .comment(r.getComment())
                .createdAt(r.getCreatedAt())
                .updatedAt(r.getUpdatedAt())
                .build();
    }

    /**
     * Public / Customer endpoint to retrieve sanitized reviews for a specific bus schedule or hotel property.
     * Excludes PII such as bookingRef and customerId.
     */
    @GetMapping("/service/{serviceType}/{serviceId}")
    public ResponseEntity<List<ServiceReviewResponse>> getServiceReviews(@PathVariable String serviceType, @PathVariable Long serviceId) {
        if (serviceType == null || serviceType.isBlank() || serviceId == null || serviceId <= 0) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        List<ServiceReviewResponse> sanitized = reviewRepository
                .findByServiceTypeAndServiceIdOrderByCreatedAtDesc(serviceType.trim().toUpperCase(), serviceId)
                .stream()
                .map(this::mapToServiceReviewResponse)
                .toList();
        return ResponseEntity.ok(sanitized);
    }

    /**
     * Public batch rating summary for BUS search results, aggregating reviews by busId
     * across both busId-tagged rows and historical scheduleIds.
     */
    @PostMapping("/service/BUS/batch-summary")
    public ResponseEntity<Map<Long, ServiceRatingSummaryResponse>> getBusBatchRatingSummary(
            @RequestBody(required = false) List<BusReviewTargetsRequest> targets) {
        if (targets == null || targets.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyMap());
        }

        Set<Long> busIdSet = new HashSet<>();
        Map<Long, Long> scheduleToBusMap = new HashMap<>();
        populateBusTargetsLookup(targets, busIdSet, scheduleToBusMap);

        if (busIdSet.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyMap());
        }

        List<Long> busIdsArg = new java.util.ArrayList<>(busIdSet);
        List<Long> scheduleIdsArg = scheduleToBusMap.isEmpty()
                ? List.of(-1L)
                : new java.util.ArrayList<>(scheduleToBusMap.keySet());

        List<Review> matched = reviewRepository.findBusReviewsForTargets(busIdsArg, scheduleIdsArg);
        Map<Long, List<Integer>> ratingsByBus = new LinkedHashMap<>();
        Set<Long> seenReviewPerBus = new HashSet<>();

        for (Review r : matched) {
            if (r == null || r.getRating() == null || r.getRating() < 1 || r.getRating() > 5) {
                continue;
            }
            Long targetBusId = (r.getBusId() != null && busIdSet.contains(r.getBusId()))
                    ? r.getBusId()
                    : (r.getServiceId() != null ? scheduleToBusMap.get(r.getServiceId()) : null);
            if (targetBusId == null) {
                continue;
            }
            if (r.getId() != null && !seenReviewPerBus.add(r.getId())) {
                continue;
            }
            ratingsByBus.computeIfAbsent(targetBusId, ignored -> new java.util.ArrayList<>()).add(r.getRating());
        }

        return ResponseEntity.ok(toRatingSummaryMap(ratingsByBus));
    }

    /**
     * Public batch rating summary for hotels keyed by hotelId.
     * Unreviewed hotels (0 reviews) are omitted.
     */
    @PostMapping("/service/HOTEL/batch-summary")
    public ResponseEntity<Map<Long, ServiceRatingSummaryResponse>> getHotelBatchRatingSummary(
            @RequestBody(required = false) List<Long> hotelIds) {
        if (hotelIds == null || hotelIds.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyMap());
        }

        List<Long> uniqueHotelIds = hotelIds.stream()
                .filter(id -> id != null && id > 0)
                .distinct()
                .toList();
        if (uniqueHotelIds.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyMap());
        }

        List<Review> matched = reviewRepository.findHotelReviewsForBatch(uniqueHotelIds);
        Map<Long, List<Integer>> ratingsByHotel = new LinkedHashMap<>();
        Set<Long> seenReviewIds = new HashSet<>();

        for (Review r : matched) {
            if (r == null || r.getServiceId() == null || r.getRating() == null
                    || r.getRating() < 1 || r.getRating() > 5) {
                continue;
            }
            if (r.getId() != null && !seenReviewIds.add(r.getId())) {
                continue;
            }
            ratingsByHotel.computeIfAbsent(r.getServiceId(), ignored -> new java.util.ArrayList<>()).add(r.getRating());
        }

        return ResponseEntity.ok(toRatingSummaryMap(ratingsByHotel));
    }

    /**
     * Public sanitized review list across multiple hotels (newest first), used by hotel partner portfolio views.
     */
    @PostMapping("/service/HOTEL/by-hotels")
    public ResponseEntity<List<ServiceReviewResponse>> getHotelReviewsByIds(
            @RequestBody(required = false) List<Long> hotelIds) {
        if (hotelIds == null || hotelIds.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }

        List<Long> uniqueHotelIds = hotelIds.stream()
                .filter(id -> id != null && id > 0)
                .distinct()
                .toList();
        if (uniqueHotelIds.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }

        List<ServiceReviewResponse> reviews = reviewRepository.findHotelReviewsForBatch(uniqueHotelIds)
                .stream()
                .map(this::mapToServiceReviewResponse)
                .toList();
        return ResponseEntity.ok(reviews);
    }

    private Map<Long, ServiceRatingSummaryResponse> toRatingSummaryMap(Map<Long, List<Integer>> ratingsByTarget) {
        Map<Long, ServiceRatingSummaryResponse> summaryMap = new LinkedHashMap<>();
        ratingsByTarget.forEach((targetId, ratings) -> {
            if (!ratings.isEmpty()) {
                double sum = 0.0;
                for (int val : ratings) {
                    sum += val;
                }
                double avg = Math.round((sum / ratings.size()) * 10.0) / 10.0;
                summaryMap.put(targetId, ServiceRatingSummaryResponse.builder()
                        .averageRating(avg)
                        .reviewCount(ratings.size())
                        .build());
            }
        });
        return summaryMap;
    }

    /**
     * Public sanitized review list for a specific bus aggregated across its busId and historical scheduleIds.
     */
    @PostMapping("/service/BUS/by-targets")
    public ResponseEntity<List<ServiceReviewResponse>> getBusReviewsByTargets(
            @RequestBody(required = false) BusReviewTargetsRequest target) {
        if (target == null || ((target.getBusId() == null || target.getBusId() <= 0)
                && (target.getScheduleIds() == null || target.getScheduleIds().isEmpty()))) {
            return ResponseEntity.ok(Collections.emptyList());
        }

        List<Long> busIdsArg = (target.getBusId() != null && target.getBusId() > 0)
                ? List.of(target.getBusId())
                : List.of(-1L);
        List<Long> scheduleIdsArg = (target.getScheduleIds() != null && !target.getScheduleIds().isEmpty())
                ? target.getScheduleIds().stream().filter(id -> id != null && id > 0).distinct().toList()
                : List.of(-1L);
        if (scheduleIdsArg.isEmpty()) {
            scheduleIdsArg = List.of(-1L);
        }

        List<ServiceReviewResponse> reviews = reviewRepository.findBusReviewsForTargets(busIdsArg, scheduleIdsArg)
                .stream()
                .map(this::mapToServiceReviewResponse)
                .toList();
        return ResponseEntity.ok(reviews);
    }

    /**
     * Public sanitized review list across an operator's bus fleet, resolving both direct busId
     * and legacy schedule-only reviews back to their owning busId.
     */
    @PostMapping("/service/BUS/by-targets-batch")
    public ResponseEntity<List<ServiceReviewResponse>> getBusReviewsByTargetsBatch(
            @RequestBody(required = false) List<BusReviewTargetsRequest> targets) {
        if (targets == null || targets.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }

        Set<Long> busIdSet = new HashSet<>();
        Map<Long, Long> scheduleToBusMap = new HashMap<>();
        populateBusTargetsLookup(targets, busIdSet, scheduleToBusMap);
        if (busIdSet.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }

        List<Long> busIdsArg = new java.util.ArrayList<>(busIdSet);
        List<Long> scheduleIdsArg = scheduleToBusMap.isEmpty()
                ? List.of(-1L)
                : new java.util.ArrayList<>(scheduleToBusMap.keySet());

        List<Review> matched = reviewRepository.findBusReviewsForTargets(busIdsArg, scheduleIdsArg);
        List<ServiceReviewResponse> result = new java.util.ArrayList<>();
        Set<Long> seenReviewIds = new HashSet<>();

        for (Review r : matched) {
            if (r == null) {
                continue;
            }
            Long resolvedBusId = (r.getBusId() != null && busIdSet.contains(r.getBusId()))
                    ? r.getBusId()
                    : (r.getServiceId() != null ? scheduleToBusMap.get(r.getServiceId()) : null);
            if (resolvedBusId == null) {
                continue;
            }
            if (r.getId() != null && !seenReviewIds.add(r.getId())) {
                continue;
            }
            ServiceReviewResponse dto = mapToServiceReviewResponse(r);
            dto.setBusId(resolvedBusId);
            result.add(dto);
        }

        return ResponseEntity.ok(result);
    }

    private void populateBusTargetsLookup(
            List<BusReviewTargetsRequest> targets,
            Set<Long> busIdSet,
            Map<Long, Long> scheduleToBusMap) {
        for (BusReviewTargetsRequest t : targets) {
            if (t == null || t.getBusId() == null || t.getBusId() <= 0) {
                continue;
            }
            busIdSet.add(t.getBusId());
            if (t.getScheduleIds() != null) {
                for (Long schedId : t.getScheduleIds()) {
                    if (schedId != null && schedId > 0) {
                        scheduleToBusMap.putIfAbsent(schedId, t.getBusId());
                    }
                }
            }
        }
    }

    /**
     * Public endpoint to retrieve top-rated featured reviews for the Home page.
     * Excludes PII such as bookingRef and customerId.
     */
    @GetMapping("/public/featured")
    public ResponseEntity<List<FeaturedReviewResponse>> getFeaturedReviews(
            @RequestParam(defaultValue = "9") int limit) {
        int boundedLimit = Math.max(1, Math.min(20, limit));
        Pageable pageable = PageRequest.of(0, boundedLimit);
        List<FeaturedReviewResponse> featured = reviewRepository.findFeaturedReviews(4, pageable)
                .stream()
                .map(r -> FeaturedReviewResponse.builder()
                        .id(r.getId())
                        .customerName(r.getCustomerName() != null && !r.getCustomerName().isBlank()
                                ? r.getCustomerName().trim()
                                : "TravelEasy Traveller")
                        .serviceType(r.getServiceType())
                        .serviceTitle(r.getServiceTitle())
                        .experienceCategory(r.getExperienceCategory())
                        .verifiedTrip(r.getVerifiedTrip() != null
                                ? r.getVerifiedTrip()
                                : (r.getBookingRef() != null && !r.getBookingRef().isBlank()))
                        .rating(r.getRating())
                        .comment(r.getComment())
                        .createdAt(r.getCreatedAt())
                        .updatedAt(r.getUpdatedAt())
                        .build())
                .toList();
        return ResponseEntity.ok(featured);
    }

    /**
     * Administrative endpoint to list all platform reviews. Requires ROLE_ADMIN.
     */
    @GetMapping("/admin/all")
    public ResponseEntity<?> getAllReviews(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        ResponseEntity<?> authError = validateAdminAuth(authHeader);
        if (authError != null) {
            return authError;
        }
        return ResponseEntity.ok(reviewRepository.findAllByOrderByCreatedAtDesc());
    }

    /**
     * Administrative endpoint to retrieve platform-wide review statistics.
     * Requires ROLE_ADMIN.
     * Uses database-level count queries and accurately reflects the reactive moderation model.
     */
    @GetMapping("/admin/stats")
    public ResponseEntity<?> getReviewStats(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        ResponseEntity<?> authError = validateAdminAuth(authHeader);
        if (authError != null) {
            return authError;
        }

        long total = reviewRepository.count();
        // In TravelEasy's reactive moderation model:
        // - All persisted reviews are live/approved (approvedReviews = totalReviews)
        // - There is no pre-publication queue (pendingReviews = 0)
        // - Rejected reviews are permanently deleted by moderators (rejectedReviews = 0)
        ReviewStatsResponse stats = ReviewStatsResponse.builder()
                .totalReviews(total)
                .pendingReviews(0L)
                .approvedReviews(total)
                .rejectedReviews(0L)
                .build();

        return ResponseEntity.ok(stats);
    }

    /**
     * Administrative endpoint to retrieve pending reviews awaiting moderation.
     * Requires ROLE_ADMIN.
     * In the existing reactive moderation model, reviews are published upon submission.
     * A pre-publication queue does not exist, so an empty paginated result is returned
     * with validated and bounded pagination parameters.
     */
    @GetMapping("/admin/pending")
    public ResponseEntity<?> getPendingReviews(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        ResponseEntity<?> authError = validateAdminAuth(authHeader);
        if (authError != null) {
            return authError;
        }

        int boundedPage = Math.max(0, page);
        int boundedSize = Math.max(1, Math.min(100, size));
        Pageable pageable = PageRequest.of(boundedPage, boundedSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        Page<PendingReviewResponse> emptyPendingPage = new PageImpl<>(Collections.emptyList(), pageable, 0);
        return ResponseEntity.ok(emptyPendingPage);
    }

    private PendingReviewResponse mapToPendingResponse(Review r) {
        return PendingReviewResponse.builder()
                .id(r.getId())
                .customerName(r.getCustomerName())
                .customerId(r.getCustomerId())
                .serviceType(r.getServiceType())
                .serviceId(r.getServiceId())
                .bookingRef(r.getBookingRef())
                .rating(r.getRating())
                .title(null) // Review title is not supported in the existing model
                .comment(r.getComment())
                .createdAt(r.getCreatedAt())
                .status(null) // No pre-publication moderation status in reactive moderation
                .build();
    }

    /**
     * Administrative endpoint to delete/moderate a review. Requires ROLE_ADMIN.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteReview(@PathVariable Long id,
                                          @RequestHeader(value = "Authorization", required = false) String authHeader) {
        ResponseEntity<?> authError = validateAdminAuth(authHeader);
        if (authError != null) {
            return authError;
        }

        return reviewRepository.findById(id).map(r -> {
            reviewRepository.delete(r);
            return ResponseEntity.ok(Map.of("message", "Review deleted by moderator"));
        }).orElse(ResponseEntity.notFound().build());
    }
}
