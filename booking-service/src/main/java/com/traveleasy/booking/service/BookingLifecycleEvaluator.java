package com.traveleasy.booking.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.traveleasy.booking.model.Booking;
import com.traveleasy.booking.model.HotelReservationSnapshot;
import com.traveleasy.booking.repository.BookingRepository;
import lombok.extern.slf4j.Slf4j;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Authoritative IST (Asia/Kolkata) lifecycle date/time evaluator shared across
 * bus and hotel booking read, reconciliation, and cancellation guards.
 */
@Slf4j
public final class BookingLifecycleEvaluator {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private static final DateTimeFormatter FLEXIBLE_12H_TIME = new DateTimeFormatterBuilder()
            .parseCaseInsensitive()
            .appendPattern("h:mm a")
            .toFormatter(Locale.ENGLISH);

    private static final DateTimeFormatter FLEXIBLE_24H_TIME = DateTimeFormatter.ofPattern("H:mm[:ss]");

    private static final Pattern BUS_DETAILS_DATE_PATTERN = Pattern.compile(
            "(?:Journey\\s+Date|Travel\\s+Date|(?:^|\\|)\\s*Date)\\s*:\\s*([0-9]{4}-[0-9]{2}-[0-9]{2})",
            Pattern.CASE_INSENSITIVE
    );

    private BookingLifecycleEvaluator() {
    }

    public static void applyBusScheduleMetadata(Booking booking, java.util.Map<String, Object> details) {
        if (booking == null || details == null || details.isEmpty()) {
            return;
        }
        if (details.get("exteriorImageUrl") != null) {
            booking.setExteriorImageUrl(String.valueOf(details.get("exteriorImageUrl")));
        }
        if (details.get("busType") != null) {
            booking.setBusType(String.valueOf(details.get("busType")));
        }
        if (details.get("facilityType") != null) {
            booking.setFacilityType(String.valueOf(details.get("facilityType")));
        }
        if (details.get("businessName") != null) {
            booking.setOperatorBusinessName(String.valueOf(details.get("businessName")));
        } else if (details.get("operatorName") != null) {
            booking.setOperatorBusinessName(String.valueOf(details.get("operatorName")));
        }
        if (details.get("travelDate") != null) {
            booking.setTravelDate(String.valueOf(details.get("travelDate")));
        }
        if (details.get("arrivalDate") != null) {
            booking.setArrivalDate(String.valueOf(details.get("arrivalDate")));
        }
        if (details.get("departureTime") != null) {
            booking.setDepartureTime(String.valueOf(details.get("departureTime")));
        }
        if (details.get("arrivalTime") != null) {
            booking.setArrivalTime(String.valueOf(details.get("arrivalTime")));
        }
        if (details.get("departureDateTime") != null) {
            booking.setDepartureDateTime(String.valueOf(details.get("departureDateTime")));
        }
        if (details.get("arrivalDateTime") != null) {
            booking.setArrivalDateTime(String.valueOf(details.get("arrivalDateTime")));
        }
    }

    public static LocalDateTime nowIst() {
        return LocalDateTime.now(HotelCancellationPolicyService.POLICY_ZONE_ID);
    }

    public static LocalDate resolveBusTravelDate(Booking booking) {
        if (booking == null) {
            return null;
        }
        LocalDate parsed = parseIsoDate(booking.getTravelDate());
        if (parsed != null) {
            return parsed;
        }
        String details = booking.getDetailsJson();
        if (details != null && !details.isBlank()) {
            Matcher matcher = BUS_DETAILS_DATE_PATTERN.matcher(details);
            if (matcher.find()) {
                parsed = parseIsoDate(matcher.group(1));
                if (parsed != null) {
                    return parsed;
                }
            }
            if (details.trim().startsWith("{")) {
                try {
                    JsonNode root = OBJECT_MAPPER.readTree(details);
                    for (String field : new String[]{"travelDate", "journeyDate", "departureDate", "date"}) {
                        if (root.hasNonNull(field)) {
                            parsed = parseIsoDate(root.get(field).asText());
                            if (parsed != null) {
                                return parsed;
                            }
                        }
                    }
                } catch (Exception ignored) {
                }
            }
        }
        return null;
    }

    public static LocalDateTime resolveBusDepartureDateTime(Booking booking) {
        if (booking == null) {
            return null;
        }
        LocalDateTime explicit = parseIsoDateTime(booking.getDepartureDateTime());
        if (explicit != null) {
            return explicit;
        }
        LocalDate travelDate = resolveBusTravelDate(booking);
        if (travelDate == null) {
            return null;
        }
        LocalTime depTime = parseFlexibleTime(booking.getDepartureTime());
        return depTime != null
                ? LocalDateTime.of(travelDate, depTime)
                : LocalDateTime.of(travelDate, LocalTime.of(23, 59, 59));
    }

    public static LocalDateTime resolveBusArrivalDateTime(Booking booking) {
        if (booking == null) {
            return null;
        }
        LocalDateTime explicit = parseIsoDateTime(booking.getArrivalDateTime());
        if (explicit != null) {
            return explicit;
        }
        LocalDate travelDate = resolveBusTravelDate(booking);
        LocalDate arrivalDate = parseIsoDate(booking.getArrivalDate());
        LocalTime depTime = parseFlexibleTime(booking.getDepartureTime());
        LocalTime arrTime = parseFlexibleTime(booking.getArrivalTime());

        if (arrivalDate != null) {
            return arrTime != null
                    ? LocalDateTime.of(arrivalDate, arrTime)
                    : LocalDateTime.of(arrivalDate, LocalTime.of(23, 59, 59));
        }

        if (travelDate == null) {
            return null;
        }

        if (arrTime != null) {
            LocalDate effectiveArrivalDate = (depTime != null && arrTime.isBefore(depTime))
                    ? travelDate.plusDays(1)
                    : travelDate;
            return LocalDateTime.of(effectiveArrivalDate, arrTime);
        }

        return LocalDateTime.of(travelDate, LocalTime.of(23, 59, 59));
    }

    public static LocalDate resolveHotelCheckInDate(Booking booking, HotelReservationSnapshot snapshot) {
        if (booking != null && booking.getCheckInDate() != null) {
            return booking.getCheckInDate();
        }
        if (snapshot != null && snapshot.getCheckInDate() != null) {
            return snapshot.getCheckInDate();
        }
        return booking != null ? booking.resolveCheckInDate() : null;
    }

    public static LocalDate resolveHotelCheckOutDate(Booking booking, HotelReservationSnapshot snapshot) {
        if (booking != null && booking.getCheckOutDate() != null) {
            return booking.getCheckOutDate();
        }
        if (snapshot != null && snapshot.getCheckOutDate() != null) {
            return snapshot.getCheckOutDate();
        }
        return booking != null ? booking.resolveCheckOutDate() : null;
    }

    public static boolean isBusDepartureElapsed(Booking booking, LocalDateTime nowIst) {
        LocalDateTime dep = resolveBusDepartureDateTime(booking);
        if (dep == null) {
            return false;
        }
        LocalDateTime refNow = nowIst != null ? nowIst : nowIst();
        return !refNow.isBefore(dep);
    }

    public static boolean isBusArrivalElapsed(Booking booking, LocalDateTime nowIst) {
        LocalDateTime arr = resolveBusArrivalDateTime(booking);
        if (arr == null) {
            return false;
        }
        LocalDateTime refNow = nowIst != null ? nowIst : nowIst();
        return !refNow.isBefore(arr);
    }

    public static boolean isHotelCheckInElapsed(Booking booking, HotelReservationSnapshot snapshot, LocalDateTime nowIst) {
        LocalDate checkIn = resolveHotelCheckInDate(booking, snapshot);
        if (checkIn == null) {
            return false;
        }
        LocalDateTime refNow = nowIst != null ? nowIst : nowIst();
        LocalDateTime scheduledCheckIn = LocalDateTime.of(checkIn, HotelCancellationPolicyService.STANDARD_CHECK_IN_TIME);
        return !refNow.isBefore(scheduledCheckIn);
    }

    public static boolean isHotelStayElapsed(Booking booking, HotelReservationSnapshot snapshot, LocalDateTime nowIst) {
        LocalDate checkOut = resolveHotelCheckOutDate(booking, snapshot);
        if (checkOut == null) {
            return false;
        }
        LocalDate refToday = (nowIst != null ? nowIst : nowIst()).toLocalDate();
        return refToday.isAfter(checkOut);
    }

    public static boolean isBusCancellable(Booking booking, LocalDateTime nowIst) {
        if (booking == null || !"CONFIRMED".equalsIgnoreCase(booking.getStatus())) {
            return false;
        }
        return !isBusDepartureElapsed(booking, nowIst) && !isBusArrivalElapsed(booking, nowIst);
    }

    public static boolean isHotelCancellable(Booking booking, HotelReservationSnapshot snapshot, LocalDateTime nowIst) {
        if (booking == null || !"CONFIRMED".equalsIgnoreCase(booking.getStatus())) {
            return false;
        }
        return !isHotelCheckInElapsed(booking, snapshot, nowIst) && !isHotelStayElapsed(booking, snapshot, nowIst);
    }

    /**
     * Transitions elapsed CONFIRMED (bus/hotel) or CHECKED_IN (hotel) bookings to COMPLETED.
     * Terminal states (CANCELLED, EXPIRED, COMPLETED, CHECKED_OUT, NO_SHOW) are left untouched.
     */
    public static boolean reconcileIfElapsed(Booking booking, HotelReservationSnapshot snapshot, LocalDateTime nowIst) {
        if (booking == null || booking.getStatus() == null) {
            return false;
        }
        String status = booking.getStatus().trim().toUpperCase(Locale.ENGLISH);
        String serviceType = booking.getServiceType() != null
                ? booking.getServiceType().trim().toUpperCase(Locale.ENGLISH)
                : "";

        if ("BUS".equals(serviceType)) {
            if ("CONFIRMED".equals(status) && isBusArrivalElapsed(booking, nowIst)) {
                booking.setStatus("COMPLETED");
                return true;
            }
            return false;
        }

        if ("HOTEL".equals(serviceType)) {
            if (("CONFIRMED".equals(status) || "CHECKED_IN".equals(status))
                    && isHotelStayElapsed(booking, snapshot, nowIst)) {
                booking.setStatus("COMPLETED");
                return true;
            }
            return false;
        }

        return false;
    }

    public static boolean reconcileAndPersistIfElapsed(
            Booking booking,
            HotelReservationSnapshot snapshot,
            BookingRepository bookingRepository,
            LocalDateTime nowIst) {
        if (reconcileIfElapsed(booking, snapshot, nowIst)) {
            if (bookingRepository != null && booking.getId() != null) {
                try {
                    bookingRepository.save(booking);
                } catch (Exception ex) {
                    log.debug("Could not persist COMPLETED lifecycle transition for booking {}: {}",
                            booking.getBookingRef(), ex.getMessage());
                }
            }
            return true;
        }
        return false;
    }

    private static LocalDate parseIsoDate(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim();
        if (trimmed.length() >= 10) {
            try {
                return LocalDate.parse(trimmed.substring(0, 10));
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    private static LocalDateTime parseIsoDateTime(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return LocalDateTime.parse(raw.trim());
        } catch (Exception ignored) {
            return null;
        }
    }

    private static LocalTime parseFlexibleTime(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String clean = raw.trim();
        try {
            return LocalTime.parse(clean, FLEXIBLE_24H_TIME);
        } catch (Exception ignored) {
        }
        try {
            return LocalTime.parse(clean.toUpperCase(Locale.ENGLISH), FLEXIBLE_12H_TIME);
        } catch (Exception ignored) {
        }
        return null;
    }
}
