package com.traveleasy.booking.service;

import com.traveleasy.booking.model.Booking;
import com.traveleasy.booking.model.HotelReservationSnapshot;
import com.traveleasy.booking.repository.BookingRepository;
import com.traveleasy.booking.repository.HotelReservationSnapshotRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Periodic reconciliation job transitioning elapsed CONFIRMED / CHECKED_IN bookings to COMPLETED.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BookingLifecycleScheduler {

    private final BookingRepository bookingRepository;
    private final HotelReservationSnapshotRepository snapshotRepository;

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${bus.service.url:http://localhost:8082}")
    private String busServiceUrl;

    @Scheduled(fixedDelayString = "${booking.lifecycle.reconcile-delay:300000}")
    @Transactional
    public void reconcileElapsedBookings() {
        if (!bookingRepository.existsActiveLifecycleBookings()) {
            return;
        }

        List<Booking> activeBookings = bookingRepository.findByStatusIn(List.of("CONFIRMED", "CHECKED_IN"));
        if (activeBookings == null || activeBookings.isEmpty()) {
            return;
        }

        LocalDateTime nowIst = BookingLifecycleEvaluator.nowIst();
        Map<Long, Map<String, Object>> localScheduleCache = new HashMap<>();
        int completedCount = 0;

        for (Booking booking : activeBookings) {
            if (booking == null) {
                continue;
            }
            HotelReservationSnapshot snapshot = null;
            if ("HOTEL".equalsIgnoreCase(booking.getServiceType()) && booking.getId() != null) {
                snapshot = snapshotRepository.findByBookingId(booking.getId()).orElse(null);
            } else if ("BUS".equalsIgnoreCase(booking.getServiceType()) && booking.getServiceId() != null) {
                enrichBusScheduleDates(booking, localScheduleCache);
            }

            if (BookingLifecycleEvaluator.reconcileIfElapsed(booking, snapshot, nowIst)) {
                bookingRepository.save(booking);
                completedCount += 1;
            }
        }

        if (completedCount > 0) {
            log.info("Lifecycle reconciliation marked {} elapsed booking(s) as COMPLETED.", completedCount);
        }
    }

    @SuppressWarnings("unchecked")
    private void enrichBusScheduleDates(Booking booking, Map<Long, Map<String, Object>> scheduleCache) {
        Long scheduleId = booking.getServiceId();
        Map<String, Object> layout = scheduleCache.computeIfAbsent(scheduleId, id -> {
            try {
                String url = busServiceUrl + "/api/buses/schedules/" + id + "/layout";
                ResponseEntity<Map> res = restTemplate.getForEntity(url, Map.class);
                if (res.getStatusCode().is2xxSuccessful() && res.getBody() != null) {
                    return (Map<String, Object>) res.getBody();
                }
            } catch (Exception ignored) {
            }
            return Map.of();
        });
        BookingLifecycleEvaluator.applyBusScheduleMetadata(booking, layout);
    }
}
