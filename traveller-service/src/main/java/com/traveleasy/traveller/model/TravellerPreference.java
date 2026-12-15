package com.traveleasy.traveller.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "traveller_preferences")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TravellerPreference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long userId;

    @Builder.Default
    private String seatPreference = "WINDOW"; // WINDOW, AISLE, NO_PREFERENCE

    @Builder.Default
    private String berthPreference = "LOWER"; // LOWER, UPPER, NO_PREFERENCE

    @Builder.Default
    private String busTypePreference = "NO_PREFERENCE"; // SEATER, SLEEPER, SEATER_CUM_SLEEPER, NO_PREFERENCE

    @Builder.Default
    private String busAcPreference = "NO_PREFERENCE"; // AC, NON_AC, NO_PREFERENCE

    @Builder.Default
    private String hotelRoomTypePreference = "NO_PREFERENCE"; // STANDARD, DELUXE, SUITE, FAMILY, NO_PREFERENCE

    @Builder.Default
    private String hotelBedPreference = "NO_PREFERENCE"; // KING, QUEEN, TWIN, NO_PREFERENCE

    @Builder.Default
    private String hotelMealPreference = "NO_PREFERENCE"; // ROOM_ONLY, BREAKFAST_INCLUDED, HALF_BOARD, NO_PREFERENCE

    @Builder.Default
    private boolean nonSmokingRoom = true;

    @Builder.Default
    private String mealPreference = "VEG"; // VEG, NON_VEG, JAIN, ANY

    @Builder.Default
    private String preferredCurrency = "INR";

    @Builder.Default
    private boolean emailNotifications = true;

    @Builder.Default
    private boolean smsNotifications = true;

    @Builder.Default
    private boolean tripRemindersEnabled = true;

    @Builder.Default
    private boolean inAppNotificationsEnabled = true;

    @Builder.Default
    private boolean promotionalEmailsEnabled = false;

    @Builder.Default
    private String timeFormat = "12H"; // 12H, 24H

    @Builder.Default
    private String defaultDashboardTab = "dashboard"; // dashboard, bus, hotel

    @Builder.Default
    private boolean autoFillCheckout = true;

    @Builder.Default
    private boolean maskIdProofsByDefault = true;

    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
}
