package com.traveleasy.booking.service;

import com.traveleasy.booking.model.Booking;
import com.traveleasy.booking.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class BookingExpiryReconciliationService {

    private final BookingRepository bookingRepository;
    private final BookingStateTransitionService stateTransitionService;
    private final BookingInternalTokenService internalTokenService;
    private final com.traveleasy.booking.repository.HotelReservationSnapshotRepository snapshotRepository;
    private RestTemplate restTemplate = new RestTemplate();

    public void setRestTemplate(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    @Value("${bus.service.url:http://localhost:8082}")
    private String busServiceUrl;

    @Value("${hotel.service.url:http://localhost:8083}")
    private String hotelServiceUrl;

    @Value("${payment.service.url:http://localhost:8085}")
    private String paymentServiceUrl;

    /**
     * Periodic reconciliation job checking for expired bookings (every 30 seconds).
     * Authoritatively transitions unpaid bookings past the 15-minute hold to EXPIRED.
     */
    @Scheduled(fixedRate = 30000)
    @Transactional
    public void reconcileExpiredBookings() {
        LocalDateTime now = LocalDateTime.now();
        List<Booking> candidates = bookingRepository.findByStatusInAndExpiresAtBefore(
                List.of("PENDING_PAYMENT", "INITIATED"), now);

        if (candidates == null || candidates.isEmpty()) {
            candidates = bookingRepository.findByStatusInAndBookingDateBefore(
                    List.of("PENDING_PAYMENT", "INITIATED"), now.minusMinutes(15));
        }

        if (candidates == null || candidates.isEmpty()) {
            return;
        }

        log.info("Found {} pending booking(s) past expiration threshold", candidates.size());

        for (Booking booking : candidates) {
            expireSingleBooking(booking);
        }
    }

    @Transactional
    public boolean expireBookingByRef(String bookingRef) {
        if (bookingRef == null || bookingRef.isBlank()) {
            return false;
        }
        return bookingRepository.findByBookingRef(bookingRef)
                .map(this::expireSingleBooking)
                .orElse(false);
    }

    @Transactional
    public boolean expireSingleBooking(Booking booking) {
        if (booking == null || booking.getBookingRef() == null) {
            return false;
        }

        // Concurrency-safe pessimistic write lock to coordinate with payment confirmation (WP-HB-05 Part A)
        Optional<Booking> lockedOpt = bookingRepository.findByBookingRefForUpdate(booking.getBookingRef());
        if (lockedOpt.isEmpty()) {
            lockedOpt = bookingRepository.findByBookingRef(booking.getBookingRef());
        }
        if (lockedOpt.isEmpty()) {
            lockedOpt = Optional.of(booking);
        }
        Booking lockedBooking = lockedOpt.get();

        if ("CONFIRMED".equalsIgnoreCase(lockedBooking.getStatus())
                || "COMPLETED".equalsIgnoreCase(lockedBooking.getStatus())
                || "CHECKED_IN".equalsIgnoreCase(lockedBooking.getStatus())
                || "CHECKED_OUT".equalsIgnoreCase(lockedBooking.getStatus())
                || "NO_SHOW".equalsIgnoreCase(lockedBooking.getStatus())
                || "CANCELLED".equalsIgnoreCase(lockedBooking.getStatus())
                || "EXPIRED".equalsIgnoreCase(lockedBooking.getStatus())) {
            return false;
        }

        // 1. Verify with Payment Service before expiring
        boolean paymentCaptured = isPaymentSuccessful(lockedBooking.getBookingRef());

        if (paymentCaptured) {
            log.info("Booking {} has confirmed payment. Attempting authoritative seat/room confirmation.", lockedBooking.getBookingRef());
            boolean seatsConfirmed = confirmSeatsInBusService(lockedBooking);
            boolean roomsConfirmed = confirmRoomsInHotelService(lockedBooking);
            if (seatsConfirmed && roomsConfirmed) {
                stateTransitionService.confirmBooking(lockedBooking);
                snapshotRepository.findByBookingId(lockedBooking.getId()).ifPresent(snapshot -> {
                    snapshot.setStatus("CONFIRMED");
                    if (snapshot.getAllocations() != null) {
                        snapshot.getAllocations().forEach(a -> a.setStatus("CONFIRMED"));
                    }
                    snapshotRepository.save(snapshot);
                });
                log.info("Booking {} successfully recovered and marked CONFIRMED.", lockedBooking.getBookingRef());
                return false;
            } else {
                // Race condition: payment arrived late, but inventory is already taken!
                log.warn("Late payment detected for booking {}, but inventory is already allocated to another traveller. Initiating automatic refund.",
                        lockedBooking.getBookingRef());
                processRefund(lockedBooking.getBookingRef(), lockedBooking.getTotalAmount(), "Inventory hold expired and allocated to another traveller");
                lockedBooking.setStatus("EXPIRED");
                bookingRepository.save(lockedBooking);
                snapshotRepository.findByBookingId(lockedBooking.getId()).ifPresent(snapshot -> {
                    snapshot.setStatus("EXPIRED");
                    if (snapshot.getAllocations() != null) {
                        snapshot.getAllocations().forEach(a -> a.setStatus("EXPIRED"));
                    }
                    snapshotRepository.save(snapshot);
                });
                return true;
            }
        }

        // 2. Unpaid: transition status to EXPIRED
        log.warn("Expiring unpaid booking {} (held for customer {})", lockedBooking.getBookingRef(), lockedBooking.getCustomerId());
        lockedBooking.setStatus("EXPIRED");
        bookingRepository.save(lockedBooking);
        snapshotRepository.findByBookingId(lockedBooking.getId()).ifPresent(snapshot -> {
            snapshot.setStatus("EXPIRED");
            if (snapshot.getAllocations() != null) {
                snapshot.getAllocations().forEach(a -> a.setStatus("EXPIRED"));
            }
            snapshotRepository.save(snapshot);
        });

        // 3. Release any remaining held seats or rooms in provider services
        releaseSeatsInBusService(lockedBooking);
        releaseRoomsInHotelService(lockedBooking);
        return true;
    }

    private boolean isPaymentSuccessful(String bookingRef) {
        if (bookingRef == null || bookingRef.isBlank()) {
            return false;
        }
        try {
            String url = paymentServiceUrl + "/api/payments/booking/" + bookingRef;
            ResponseEntity<Map> resp = restTemplate.getForEntity(url, Map.class);
            if (resp.getStatusCode().is2xxSuccessful() && resp.getBody() != null) {
                Object status = resp.getBody().get("status");
                return "SUCCESS".equalsIgnoreCase(String.valueOf(status));
            }
        } catch (Exception e) {
            log.debug("Payment status check for booking {}: {}", bookingRef, e.getMessage());
        }
        return false;
    }

    private boolean confirmSeatsInBusService(Booking booking) {
        if (!"BUS".equalsIgnoreCase(booking.getServiceType()) || booking.getServiceId() == null) {
            return true;
        }
        List<String> seats = extractSeatNumbers(booking.getDetailsJson());
        if (seats.isEmpty()) {
            return true;
        }
        try {
            String url = busServiceUrl + "/api/buses/schedules/" + booking.getServiceId() + "/confirm-seats?bookingRef=" + booking.getBookingRef();
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-Internal-Service", "booking-service");
            HttpEntity<List<String>> entity = new HttpEntity<>(seats, headers);
            ResponseEntity<Map> resp = restTemplate.exchange(url, HttpMethod.PUT, entity, Map.class);
            return resp.getStatusCode().is2xxSuccessful();
        } catch (Exception e) {
            log.warn("Failed to confirm seats in bus-service for booking {}: {}", booking.getBookingRef(), e.getMessage());
            return false;
        }
    }

    private void releaseSeatsInBusService(Booking booking) {
        if (!"BUS".equalsIgnoreCase(booking.getServiceType()) || booking.getServiceId() == null) {
            return;
        }
        List<String> seats = extractSeatNumbers(booking.getDetailsJson());
        if (seats.isEmpty()) {
            return;
        }
        try {
            String url = busServiceUrl + "/api/buses/schedules/" + booking.getServiceId() + "/release-seats?bookingRef=" + booking.getBookingRef();
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-Internal-Service", "booking-service");
            HttpEntity<List<String>> entity = new HttpEntity<>(seats, headers);
            restTemplate.exchange(url, HttpMethod.PUT, entity, Map.class);
            log.info("Released expired seats {} for schedule {} via bus-service", seats, booking.getServiceId());
        } catch (Exception e) {
            log.error("Failed to release seats in bus-service for booking {}: {}", booking.getBookingRef(), e.getMessage());
        }
    }

    private boolean confirmRoomsInHotelService(Booking booking) {
        if (!"HOTEL".equalsIgnoreCase(booking.getServiceType()) || booking.getServiceId() == null) {
            return true;
        }
        if (booking.getBookingRef() == null || booking.getBookingRef().isBlank()) {
            return true;
        }
        if (!booking.isDateWiseBooking()) {
            return true;
        }
        try {
            String url = hotelServiceUrl + "/api/hotels/rooms/confirm-stay?bookingRef=" + booking.getBookingRef();
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            String internalToken = internalTokenService.generateInternalToken();
            headers.set("Authorization", "Bearer " + internalToken);
            headers.set("X-Internal-Token", internalToken);
            headers.set("X-Internal-Service", "booking-service");
            HttpEntity<Void> entity = new HttpEntity<>(headers);
            ResponseEntity<Map> resp = restTemplate.exchange(url, HttpMethod.PUT, entity, Map.class);
            boolean success = resp.getStatusCode().is2xxSuccessful();
            if (success) {
                log.info("Confirmed stay inventory for bookingRef {} via hotel-service", booking.getBookingRef());
            }
            return success;
        } catch (org.springframework.web.client.HttpClientErrorException e) {
            log.warn("Stay allocation in hotel-service rejected confirmation for bookingRef {}: {}", booking.getBookingRef(), e.getMessage());
            return false;
        } catch (Exception e) {
            log.warn("Failed to confirm rooms in hotel-service for bookingRef {}: {}", booking.getBookingRef(), e.getMessage());
            return false;
        }
    }

    private void releaseRoomsInHotelService(Booking booking) {
        if (!"HOTEL".equalsIgnoreCase(booking.getServiceType())) {
            return;
        }
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            String internalToken = internalTokenService.generateInternalToken();
            headers.set("Authorization", "Bearer " + internalToken);
            headers.set("X-Internal-Token", internalToken);
            headers.set("X-Internal-Service", "booking-service");

            // 1. Authoritative date-wise release for all date-wise bookings (WP-03)
            if (booking.isDateWiseBooking()) {
                if (booking.getBookingRef() != null && !booking.getBookingRef().isBlank()) {
                    try {
                        String stayUrl = hotelServiceUrl + "/api/hotels/rooms/release-stay?bookingRef=" + booking.getBookingRef();
                        HttpEntity<Void> stayEntity = new HttpEntity<>(headers);
                        ResponseEntity<Map> stayResp = restTemplate.exchange(stayUrl, HttpMethod.POST, stayEntity, Map.class);
                        if (stayResp.getStatusCode().is2xxSuccessful()) {
                            log.info("Authoritatively released expired stay inventory for bookingRef {} via hotel-service", booking.getBookingRef());
                            return;
                        }
                    } catch (Exception e) {
                        log.warn("Failed to release date-wise stay inventory for booking {}: {}", booking.getBookingRef(), e.getMessage());
                    }
                }
                // Date-wise bookings must NEVER fall back to legacy count-based release
                return;
            }

            // 2. Genuine legacy bookings fallback to count-based release
            if (booking.getServiceId() == null) {
                return;
            }
            int count = 1;
            if (booking.getDetailsJson() != null) {
                Pattern pattern = Pattern.compile("Rooms?:\\s*(\\d+)", Pattern.CASE_INSENSITIVE);
                Matcher matcher = pattern.matcher(booking.getDetailsJson());
                if (matcher.find()) {
                    count = Integer.parseInt(matcher.group(1));
                }
            }
            String url = hotelServiceUrl + "/api/hotels/rooms/" + booking.getServiceId() + "/release?count=" + count;
            HttpEntity<Void> entity = new HttpEntity<>(headers);
            restTemplate.exchange(url, HttpMethod.PUT, entity, Map.class);
            log.info("Released expired rooms (count {}) for legacy booking {} via hotel-service", count, booking.getBookingRef());
        } catch (Exception e) {
            log.warn("Failed to release rooms in hotel-service for booking {}: {}", booking.getBookingRef(), e.getMessage());
        }
    }

    private void processRefund(String bookingRef, Double totalAmount, String reason) {
        try {
            String url = paymentServiceUrl + "/api/payments/refund/booking/" + bookingRef;
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-Internal-Service", "booking-service");
            Map<String, Object> reqBody = new java.util.HashMap<>();
            if (totalAmount != null) {
                reqBody.put("amount", totalAmount);
            }
            reqBody.put("reason", reason);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(reqBody, headers);
            restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);
            log.info("Automatic refund triggered for expired booking {}", bookingRef);
        } catch (Exception e) {
            log.error("Failed to process refund for booking {}: {}", bookingRef, e.getMessage());
        }
    }

    private List<String> extractSeatNumbers(String detailsJson) {
        List<String> seats = new ArrayList<>();
        if (detailsJson == null || detailsJson.isBlank()) {
            return seats;
        }
        Pattern pattern = Pattern.compile("Seats:\\s*([^|\\n]+)", Pattern.CASE_INSENSITIVE);
        Matcher matcher = pattern.matcher(detailsJson);
        if (matcher.find()) {
            String seatsStr = matcher.group(1).trim();
            for (String s : seatsStr.split(",")) {
                String clean = s.trim();
                if (!clean.isEmpty()) {
                    seats.add(clean);
                }
            }
        }
        return seats;
    }
}
