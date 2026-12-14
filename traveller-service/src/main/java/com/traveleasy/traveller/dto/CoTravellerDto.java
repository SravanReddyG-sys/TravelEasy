package com.traveleasy.traveller.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CoTravellerDto {
    private Long id;
    private Long userId;
    private String fullName;
    private LocalDate dateOfBirth;
    private Integer age;
    private String gender;
    private String relationship;
    private String idProofType;
    private String idProofNumber;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
