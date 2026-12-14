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
public class UpdateProfileRequest {
    private LocalDate dateOfBirth;
    private String gender;
    private String nationality;
    private String address;
    private String locality;
    private String city;
    private String state;
    private String pincode;
    private String mobileNumber;
    private String emergencyContactName;
    private String emergencyContactPhone;
    private String idProofType;
    private String idProofNumber;
}
