package com.traveleasy.traveller.service;

import com.traveleasy.traveller.dto.TravellerPreferenceDto;
import com.traveleasy.traveller.dto.UpdatePreferenceRequest;
import com.traveleasy.traveller.model.TravellerPreference;
import com.traveleasy.traveller.repository.TravellerPreferenceRepository;
import com.traveleasy.traveller.security.TravellerPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class TravellerPreferenceService {

    private final TravellerPreferenceRepository preferenceRepository;

    @Transactional
    public TravellerPreferenceDto getPreferences(TravellerPrincipal principal) {
        TravellerPreference pref = preferenceRepository.findByUserId(principal.getUserId())
                .orElseGet(() -> preferenceRepository.save(TravellerPreference.builder()
                        .userId(principal.getUserId())
                        .build()));

        return mapToDto(pref);
    }

    @Transactional
    public TravellerPreferenceDto updatePreferences(TravellerPrincipal principal, UpdatePreferenceRequest request) {
        TravellerPreference pref = preferenceRepository.findByUserId(principal.getUserId())
                .orElseGet(() -> TravellerPreference.builder().userId(principal.getUserId()).build());

        if (request.getSeatPreference() != null) pref.setSeatPreference(request.getSeatPreference().trim().toUpperCase());
        if (request.getBerthPreference() != null) pref.setBerthPreference(request.getBerthPreference().trim().toUpperCase());
        if (request.getBusTypePreference() != null) pref.setBusTypePreference(request.getBusTypePreference().trim().toUpperCase());
        if (request.getBusAcPreference() != null) pref.setBusAcPreference(request.getBusAcPreference().trim().toUpperCase());
        if (request.getHotelRoomTypePreference() != null) pref.setHotelRoomTypePreference(request.getHotelRoomTypePreference().trim().toUpperCase());
        if (request.getHotelBedPreference() != null) pref.setHotelBedPreference(request.getHotelBedPreference().trim().toUpperCase());
        if (request.getHotelMealPreference() != null) pref.setHotelMealPreference(request.getHotelMealPreference().trim().toUpperCase());
        if (request.getNonSmokingRoom() != null) pref.setNonSmokingRoom(request.getNonSmokingRoom());
        if (request.getMealPreference() != null) pref.setMealPreference(request.getMealPreference().trim().toUpperCase());
        if (request.getPreferredCurrency() != null) pref.setPreferredCurrency(request.getPreferredCurrency().trim().toUpperCase());
        if (request.getEmailNotifications() != null) pref.setEmailNotifications(request.getEmailNotifications());
        if (request.getSmsNotifications() != null) pref.setSmsNotifications(request.getSmsNotifications());
        pref.setUpdatedAt(LocalDateTime.now());

        TravellerPreference saved = preferenceRepository.save(pref);
        return mapToDto(saved);
    }

    private TravellerPreferenceDto mapToDto(TravellerPreference pref) {
        return TravellerPreferenceDto.builder()
                .id(pref.getId())
                .userId(pref.getUserId())
                .seatPreference(pref.getSeatPreference())
                .berthPreference(pref.getBerthPreference())
                .busTypePreference(pref.getBusTypePreference() != null ? pref.getBusTypePreference() : "NO_PREFERENCE")
                .busAcPreference(pref.getBusAcPreference() != null ? pref.getBusAcPreference() : "NO_PREFERENCE")
                .hotelRoomTypePreference(pref.getHotelRoomTypePreference() != null ? pref.getHotelRoomTypePreference() : "NO_PREFERENCE")
                .hotelBedPreference(pref.getHotelBedPreference() != null ? pref.getHotelBedPreference() : "NO_PREFERENCE")
                .hotelMealPreference(pref.getHotelMealPreference() != null ? pref.getHotelMealPreference() : "NO_PREFERENCE")
                .nonSmokingRoom(pref.isNonSmokingRoom())
                .mealPreference(pref.getMealPreference())
                .preferredCurrency(pref.getPreferredCurrency())
                .emailNotifications(pref.isEmailNotifications())
                .smsNotifications(pref.isSmsNotifications())
                .updatedAt(pref.getUpdatedAt())
                .build();
    }
}
