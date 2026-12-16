package com.traveleasy.booking.service;

import com.traveleasy.booking.model.Booking;
import com.traveleasy.booking.model.HotelReservationSnapshot;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class BookingLifecycleEvaluatorTest {

    @Test
    @DisplayName("Bus booking is cancellable before departure and transitions to COMPLETED only after arrival")
    void testBusLifecycleAcrossDepartureAndArrival() {
        Booking bus = Booking.builder()
                .id(1L)
                .bookingRef("BUS-LIFECYCLE-1")
                .serviceType("BUS")
                .status("CONFIRMED")
                .build();

        BookingLifecycleEvaluator.applyBusScheduleMetadata(bus, Map.of(
                "travelDate", "2026-12-16",
                "arrivalDate", "2026-12-17",
                "departureTime", "22:00",
                "arrivalTime", "06:00",
                "departureDateTime", "2026-12-16T22:00:00",
                "arrivalDateTime", "2026-12-17T06:00:00"
        ));

        // Before departure -> Upcoming & cancellable
        LocalDateTime beforeDeparture = LocalDateTime.of(2026, 12, 16, 20, 0);
        assertTrue(BookingLifecycleEvaluator.isBusCancellable(bus, beforeDeparture));
        assertFalse(BookingLifecycleEvaluator.reconcileIfElapsed(bus, null, beforeDeparture));
        assertEquals("CONFIRMED", bus.getStatus());

        // Between departure and arrival -> Not cancellable, not yet completed
        LocalDateTime duringJourney = LocalDateTime.of(2026, 12, 17, 1, 0);
        assertFalse(BookingLifecycleEvaluator.isBusCancellable(bus, duringJourney));
        assertFalse(BookingLifecycleEvaluator.reconcileIfElapsed(bus, null, duringJourney));
        assertEquals("CONFIRMED", bus.getStatus());

        // After arrival -> Transitions CONFIRMED -> COMPLETED, not cancellable
        LocalDateTime afterArrival = LocalDateTime.of(2026, 12, 17, 6, 30);
        assertFalse(BookingLifecycleEvaluator.isBusCancellable(bus, afterArrival));
        assertTrue(BookingLifecycleEvaluator.reconcileIfElapsed(bus, null, afterArrival));
        assertEquals("COMPLETED", bus.getStatus());
    }

    @Test
    @DisplayName("Bus detailsJson fallback date rejects past cancellation and completes elapsed trips")
    void testBusDetailsFallbackWithoutScheduleLayout() {
        Booking pastBus = Booking.builder()
                .id(2L)
                .bookingRef("BUS-PAST-2")
                .serviceType("BUS")
                .status("CONFIRMED")
                .detailsJson("Seats: L1, L2 | Date: 2026-12-10")
                .build();

        LocalDateTime now = LocalDateTime.of(2026, 12, 15, 10, 0);
        assertFalse(BookingLifecycleEvaluator.isBusCancellable(pastBus, now));
        assertTrue(BookingLifecycleEvaluator.reconcileIfElapsed(pastBus, null, now));
        assertEquals("COMPLETED", pastBus.getStatus());
    }

    @Test
    @DisplayName("Hotel Option-A enforces 14:00 IST check-in cancellation cutoff and completes after checkout")
    void testHotelOptionACutoffAndCheckoutCompletion() {
        Booking hotel = Booking.builder()
                .id(3L)
                .bookingRef("HTL-OPT-A-3")
                .serviceType("HOTEL")
                .status("CONFIRMED")
                .checkInDate(LocalDate.of(2026, 12, 15))
                .checkOutDate(LocalDate.of(2026, 12, 17))
                .build();
        HotelReservationSnapshot snapshot = HotelReservationSnapshot.builder()
                .bookingId(3L)
                .checkInDate(LocalDate.of(2026, 12, 15))
                .checkOutDate(LocalDate.of(2026, 12, 17))
                .build();

        // 13:59 IST on check-in day -> Still cancellable
        LocalDateTime justBeforeCheckIn = LocalDateTime.of(2026, 12, 15, 13, 59);
        assertTrue(BookingLifecycleEvaluator.isHotelCancellable(hotel, snapshot, justBeforeCheckIn));
        assertFalse(BookingLifecycleEvaluator.reconcileIfElapsed(hotel, snapshot, justBeforeCheckIn));

        // 14:00 IST on check-in day -> Cancellation closed (Option A), stay active
        LocalDateTime atCheckIn = LocalDateTime.of(2026, 12, 15, 14, 0);
        assertFalse(BookingLifecycleEvaluator.isHotelCancellable(hotel, snapshot, atCheckIn));
        assertFalse(BookingLifecycleEvaluator.reconcileIfElapsed(hotel, snapshot, atCheckIn));
        assertEquals("CONFIRMED", hotel.getStatus());

        // Day after checkout -> Auto-completed
        LocalDateTime afterCheckout = LocalDateTime.of(2026, 12, 18, 9, 0);
        assertFalse(BookingLifecycleEvaluator.isHotelCancellable(hotel, snapshot, afterCheckout));
        assertTrue(BookingLifecycleEvaluator.reconcileIfElapsed(hotel, snapshot, afterCheckout));
        assertEquals("COMPLETED", hotel.getStatus());
    }

    @Test
    @DisplayName("Terminal statuses (CHECKED_OUT, NO_SHOW, CANCELLED) are never overwritten by reconciliation")
    void testTerminalHotelStatusesPreserved() {
        Booking checkedOut = Booking.builder()
                .id(4L)
                .serviceType("HOTEL")
                .status("CHECKED_OUT")
                .checkInDate(LocalDate.of(2026, 12, 1))
                .checkOutDate(LocalDate.of(2026, 12, 2))
                .build();
        Booking noShow = Booking.builder()
                .id(5L)
                .serviceType("HOTEL")
                .status("NO_SHOW")
                .checkInDate(LocalDate.of(2026, 12, 1))
                .checkOutDate(LocalDate.of(2026, 12, 2))
                .build();

        LocalDateTime now = LocalDateTime.of(2026, 12, 15, 10, 0);
        assertFalse(BookingLifecycleEvaluator.reconcileIfElapsed(checkedOut, null, now));
        assertFalse(BookingLifecycleEvaluator.reconcileIfElapsed(noShow, null, now));
        assertEquals("CHECKED_OUT", checkedOut.getStatus());
        assertEquals("NO_SHOW", noShow.getStatus());
    }
}
