package com.traveleasy.review.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "reviews", indexes = {
    @Index(name = "idx_reviews_created_at", columnList = "createdAt"),
    @Index(name = "idx_reviews_service", columnList = "serviceType, serviceId"),
    @Index(name = "idx_reviews_bus_type", columnList = "busId, serviceType"),
    @Index(name = "idx_reviews_customer_type", columnList = "customerId, serviceType")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Review {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String bookingRef;
    private Long customerId;
    private String customerName;

    private String serviceType; // BUS, HOTEL, PLATFORM
    private Long serviceId; // scheduleId/busId or hotelId (null for PLATFORM)
    private Long busId; // Resolved parent busId for BUS reviews (aggregates across trip dates)
    @Column(length = 255)
    private String serviceTitle; // Display context e.g. route, hotel name, or TravelEasy Platform
    @Column(length = 64)
    private String experienceCategory; // Optional category for PLATFORM feedback
    private Boolean verifiedTrip; // Authoritative flag: completed booking review or customer with >=1 completed trip
    private Integer rating; // 1 to 5

    @Column(length = 1000)
    private String comment;

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime updatedAt;
}
