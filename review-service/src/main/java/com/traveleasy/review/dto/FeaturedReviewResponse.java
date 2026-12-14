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
public class FeaturedReviewResponse {
    private Long id;
    private String customerName;
    private String serviceType;
    private Integer rating;
    private String comment;
    private LocalDateTime createdAt;
}
