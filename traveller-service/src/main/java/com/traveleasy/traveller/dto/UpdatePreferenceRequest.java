package com.traveleasy.traveller.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdatePreferenceRequest {
    private String seatPreference;
    private String berthPreference;
    private String busTypePreference;
    private String busAcPreference;
    private String hotelRoomTypePreference;
    private String hotelBedPreference;
    private String hotelMealPreference;
    private Boolean nonSmokingRoom;
    private String mealPreference;
    private String preferredCurrency;
    private Boolean emailNotifications;
    private Boolean smsNotifications;
    private Boolean tripRemindersEnabled;
    private Boolean inAppNotificationsEnabled;
    private Boolean promotionalEmailsEnabled;
    private String timeFormat;
    private String defaultDashboardTab;
    private Boolean autoFillCheckout;
    private Boolean maskIdProofsByDefault;
}
