package com.traveleasy.review.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServiceReviewResponse {
    private Long id;
    private String customerName;
    private String serviceType;
    private Long serviceId;
    private Long busId;
    private String serviceTitle;
    private Boolean verifiedTrip;
    private Integer rating;
    private String comment;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
