package com.traveleasy.review.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServiceRatingSummaryResponse {
    private Double averageRating;
    private Integer reviewCount;
}
