package com.traveleasy.review.repository;

import com.traveleasy.review.model.Review;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByServiceTypeAndServiceIdOrderByCreatedAtDesc(String serviceType, Long serviceId);
    List<Review> findByCustomerId(Long customerId);
    boolean existsByBookingRefIgnoreCase(String bookingRef);

    @Query("SELECT r FROM Review r WHERE r.rating >= :minRating AND r.comment IS NOT NULL AND TRIM(r.comment) <> '' ORDER BY r.rating DESC, r.createdAt DESC")
    List<Review> findFeaturedReviews(@Param("minRating") int minRating, Pageable pageable);
}
