package com.traveleasy.review.repository;

import com.traveleasy.review.model.Review;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByServiceTypeAndServiceIdOrderByCreatedAtDesc(String serviceType, Long serviceId);
    List<Review> findByCustomerId(Long customerId);
    List<Review> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<Review> findAllByOrderByCreatedAtDesc();
    Optional<Review> findFirstByCustomerIdAndServiceTypeIgnoreCaseOrderByCreatedAtDesc(Long customerId, String serviceType);
    boolean existsByBookingRefIgnoreCase(String bookingRef);

    @Query("SELECT r FROM Review r WHERE r.rating >= :minRating AND r.comment IS NOT NULL AND TRIM(r.comment) <> '' ORDER BY r.rating DESC, r.createdAt DESC")
    List<Review> findFeaturedReviews(@Param("minRating") int minRating, Pageable pageable);

    @Query("SELECT r FROM Review r WHERE UPPER(r.serviceType) = 'BUS' AND (r.busId IN :busIds OR r.serviceId IN :scheduleIds) ORDER BY r.createdAt DESC")
    List<Review> findBusReviewsForTargets(@Param("busIds") List<Long> busIds, @Param("scheduleIds") List<Long> scheduleIds);

    @Query("SELECT r FROM Review r WHERE UPPER(r.serviceType) = 'HOTEL' AND r.serviceId IN :hotelIds ORDER BY r.createdAt DESC")
    List<Review> findHotelReviewsForBatch(@Param("hotelIds") List<Long> hotelIds);
}
