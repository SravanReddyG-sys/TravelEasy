package com.traveleasy.traveller.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CoTravellerRequest {
    private String fullName;
    private LocalDate dateOfBirth;
    private Integer age;
    private String gender;
    private String relationship;
    private String idProofType;
    private String idProofNumber;
}
