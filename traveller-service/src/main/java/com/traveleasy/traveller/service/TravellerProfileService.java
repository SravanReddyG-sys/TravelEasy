package com.traveleasy.traveller.service;

import com.traveleasy.traveller.dto.TravellerProfileDto;
import com.traveleasy.traveller.dto.UpdateProfileRequest;
import com.traveleasy.traveller.model.TravellerProfile;
import com.traveleasy.traveller.repository.TravellerProfileRepository;
import com.traveleasy.traveller.security.TravellerPrincipal;
import com.traveleasy.traveller.util.TravellerValidationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class TravellerProfileService {

    private final TravellerProfileRepository profileRepository;
    private final ProfilePictureStorageService pictureStorageService;

    @Transactional
    public TravellerProfileDto getProfile(TravellerPrincipal principal) {
        TravellerProfile profile = profileRepository.findByUserId(principal.getUserId())
                .orElseGet(() -> profileRepository.save(TravellerProfile.builder()
                        .userId(principal.getUserId())
                        .build()));

        return mapToDto(profile, principal);
    }

    @Transactional
    public TravellerProfileDto updateProfile(TravellerPrincipal principal, UpdateProfileRequest request) {
        TravellerProfile profile = profileRepository.findByUserId(principal.getUserId())
                .orElseGet(() -> TravellerProfile.builder().userId(principal.getUserId()).build());

        if (request.getDateOfBirth() != null) {
            TravellerValidationUtil.validateDateOfBirthNotFuture(request.getDateOfBirth(), "Date of birth");
            profile.setDateOfBirth(request.getDateOfBirth());
        }
        if (request.getGender() != null) {
            profile.setGender(TravellerValidationUtil.canonicalizeGender(request.getGender()));
        }
        if (request.getNationality() != null) {
            profile.setNationality(TravellerValidationUtil.normalizeOptionalText(request.getNationality()));
        }
        if (request.getAddress() != null) {
            profile.setAddress(TravellerValidationUtil.normalizeOptionalText(request.getAddress()));
        }
        if (request.getLocality() != null) {
            profile.setLocality(TravellerValidationUtil.normalizeOptionalText(request.getLocality()));
        }
        if (request.getCity() != null) {
            profile.setCity(TravellerValidationUtil.normalizeOptionalText(request.getCity()));
        }
        if (request.getState() != null) {
            profile.setState(TravellerValidationUtil.normalizeOptionalText(request.getState()));
        }
        if (request.getPincode() != null) {
            profile.setPincode(TravellerValidationUtil.validateAndNormalizePincode(request.getPincode()));
        }
        if (request.getMobileNumber() != null) {
            profile.setMobileNumber(TravellerValidationUtil.validateAndNormalizeIndianMobile(
                    request.getMobileNumber(), "Mobile number"));
        }
        if (request.getEmergencyContactName() != null) {
            profile.setEmergencyContactName(TravellerValidationUtil.normalizeOptionalText(request.getEmergencyContactName()));
        }
        if (request.getEmergencyContactPhone() != null) {
            profile.setEmergencyContactPhone(TravellerValidationUtil.validateAndNormalizeIndianMobile(
                    request.getEmergencyContactPhone(), "Emergency contact phone"));
        }

        if (request.getIdProofType() != null || request.getIdProofNumber() != null) {
            String effectiveType = request.getIdProofType() != null
                    ? TravellerValidationUtil.canonicalizeIdProofType(request.getIdProofType())
                    : TravellerValidationUtil.canonicalizeIdProofType(profile.getIdProofType());

            String rawNumber = request.getIdProofNumber() != null
                    ? request.getIdProofNumber()
                    : profile.getIdProofNumber();

            if (effectiveType == null) {
                if (TravellerValidationUtil.normalizeOptionalText(request.getIdProofNumber()) != null) {
                    throw new IllegalArgumentException("Please select an ID proof type before entering an ID proof number.");
                }
                profile.setIdProofType(null);
                profile.setIdProofNumber(null);
            } else {
                String validatedNumber = TravellerValidationUtil.validateAndNormalizeIdProofNumber(effectiveType, rawNumber);
                profile.setIdProofType(effectiveType);
                profile.setIdProofNumber(validatedNumber);
            }
        }

        profile.setUpdatedAt(LocalDateTime.now());

        TravellerProfile saved = profileRepository.save(profile);
        return mapToDto(saved, principal);
    }

    @Transactional
    public TravellerProfileDto uploadProfilePicture(TravellerPrincipal principal, MultipartFile file) {
        TravellerProfile profile = profileRepository.findByUserId(principal.getUserId())
                .orElseGet(() -> TravellerProfile.builder().userId(principal.getUserId()).build());

        String oldUrl = profile.getProfilePictureUrl();
        String filename = pictureStorageService.storePicture(principal.getUserId(), file);
        profile.setProfilePictureUrl(ProfilePictureStorageService.PICTURE_URL_PREFIX + filename);
        profile.setUpdatedAt(LocalDateTime.now());

        TravellerProfile saved = profileRepository.save(profile);
        if (oldUrl != null && !oldUrl.equals(saved.getProfilePictureUrl())) {
            pictureStorageService.deleteByUrl(oldUrl);
        }
        return mapToDto(saved, principal);
    }

    @Transactional
    public TravellerProfileDto deleteProfilePicture(TravellerPrincipal principal) {
        TravellerProfile profile = profileRepository.findByUserId(principal.getUserId())
                .orElseGet(() -> TravellerProfile.builder().userId(principal.getUserId()).build());

        String oldUrl = profile.getProfilePictureUrl();
        profile.setProfilePictureUrl(null);
        profile.setUpdatedAt(LocalDateTime.now());

        TravellerProfile saved = profileRepository.save(profile);
        pictureStorageService.deleteByUrl(oldUrl);
        return mapToDto(saved, principal);
    }

    public int calculateCompletionPercentage(TravellerProfile profile) {
        if (profile == null) return 20; // base auth info provides name/email
        int score = 20; // immutable fullName + email from auth account
        if (profile.getDateOfBirth() != null) score += 15;
        if (hasText(profile.getGender())) score += 10;
        if (hasText(profile.getLocality()) || hasText(profile.getAddress())) score += 10;
        if (hasText(profile.getCity())) score += 10;
        if (hasText(profile.getEmergencyContactName())) score += 10;
        if (hasText(profile.getEmergencyContactPhone())) score += 5;
        if (hasText(profile.getNationality())) score += 5;
        if (hasText(profile.getMobileNumber())) score += 5;
        if (hasText(profile.getIdProofNumber())) score += 5;
        if (hasText(profile.getProfilePictureUrl())) score += 5;
        return Math.min(100, score);
    }

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }

    private TravellerProfileDto mapToDto(TravellerProfile profile, TravellerPrincipal principal) {
        int percentage = calculateCompletionPercentage(profile);
        return TravellerProfileDto.builder()
                .id(profile.getId())
                .userId(principal.getUserId())
                .fullName(principal.getFullName())
                .email(principal.getEmail())
                .dateOfBirth(profile.getDateOfBirth())
                .gender(profile.getGender())
                .nationality(profile.getNationality())
                .address(profile.getAddress())
                .locality(profile.getLocality())
                .city(profile.getCity())
                .state(profile.getState())
                .pincode(profile.getPincode())
                .mobileNumber(profile.getMobileNumber())
                .emergencyContactName(profile.getEmergencyContactName())
                .emergencyContactPhone(profile.getEmergencyContactPhone())
                .idProofType(profile.getIdProofType())
                .idProofNumber(profile.getIdProofNumber())
                .profilePictureUrl(profile.getProfilePictureUrl())
                .profileComplete(percentage >= 80)
                .profileCompletionPercentage(percentage)
                .updatedAt(profile.getUpdatedAt())
                .build();
    }
}
