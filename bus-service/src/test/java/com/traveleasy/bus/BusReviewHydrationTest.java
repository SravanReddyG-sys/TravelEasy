package com.traveleasy.bus;

import com.traveleasy.bus.controller.BusController;
import com.traveleasy.bus.model.Bus;
import com.traveleasy.bus.model.BusSchedule;
import com.traveleasy.bus.repository.BusRepository;
import com.traveleasy.bus.repository.BusScheduleRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

@SpringBootTest
public class BusReviewHydrationTest {

    @Autowired
    private BusController busController;

    @Autowired
    private BusRepository busRepository;

    @Autowired
    private BusScheduleRepository scheduleRepository;

    @Test
    void testSearchBuses_HydratesRealRatingsAndLeavesUnratedNull() {
        Bus bus1 = busRepository.save(Bus.builder().operatorId(501L).busNumber("AP-REV-101").busType("AC Sleeper").totalSeats(36).build());
        Bus bus2 = busRepository.save(Bus.builder().operatorId(502L).busNumber("AP-REV-102").busType("Seater").totalSeats(40).build());

        String origin = "HydCity_" + UUID.randomUUID().toString().substring(0, 8);
        String dest = "VjaCity_" + UUID.randomUUID().toString().substring(0, 8);
        LocalDate travelDate = LocalDate.now().plusDays(4);
        scheduleRepository.save(BusSchedule.builder()
                .operatorId(501L).busId(bus1.getId()).origin(origin).destination(dest)
                .travelDate(travelDate).departureTime("21:00").arrivalTime("05:00").fare(900.0).availableSeats(20).build());
        scheduleRepository.save(BusSchedule.builder()
                .operatorId(502L).busId(bus2.getId()).origin(origin).destination(dest)
                .travelDate(travelDate).departureTime("22:00").arrivalTime("06:00").fare(650.0).availableSeats(25).build());

        RestTemplate mockRt = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.createServer(mockRt);
        server.expect(requestTo("http://localhost:8087/api/reviews/service/BUS/batch-summary"))
                .andExpect(method(POST))
                .andRespond(withSuccess("{\"" + bus1.getId() + "\":{\"averageRating\":4.6,\"reviewCount\":3}}", APPLICATION_JSON));

        busController.setReviewRestTemplate(mockRt);
        busController.setReviewServiceEnabled(true);
        try {
            ResponseEntity<List<BusSchedule>> res = busController.searchBuses(origin, dest, travelDate);
            assertEquals(200, res.getStatusCode().value());
            List<BusSchedule> list = res.getBody();
            assertNotNull(list);
            assertEquals(2, list.size());

            BusSchedule rated = list.stream().filter(s -> s.getBusId().equals(bus1.getId())).findFirst().orElseThrow();
            BusSchedule unrated = list.stream().filter(s -> s.getBusId().equals(bus2.getId())).findFirst().orElseThrow();
            assertEquals(4.6, rated.getRating());
            assertEquals(3, rated.getReviewCount());
            assertNull(unrated.getRating());
            assertEquals(0, unrated.getReviewCount());
            server.verify();
        } finally {
            busController.setReviewServiceEnabled(false);
        }
    }

    @Test
    void testSearchBuses_WhenReviewServiceFails_ReturnsResultsWithUnratedFallback() {
        Bus bus = busRepository.save(Bus.builder().operatorId(503L).busNumber("AP-REV-103").busType("AC").totalSeats(36).build());
        String origin = "FallOrigin_" + UUID.randomUUID().toString().substring(0, 8);
        String dest = "FallDest_" + UUID.randomUUID().toString().substring(0, 8);
        LocalDate travelDate = LocalDate.now().plusDays(5);
        scheduleRepository.save(BusSchedule.builder()
                .operatorId(503L).busId(bus.getId()).origin(origin).destination(dest)
                .travelDate(travelDate).departureTime("20:00").arrivalTime("04:00").fare(800.0).availableSeats(15).build());

        RestTemplate mockRt = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.createServer(mockRt);
        server.expect(requestTo("http://localhost:8087/api/reviews/service/BUS/batch-summary"))
                .andRespond(withServerError());

        busController.setReviewRestTemplate(mockRt);
        busController.setReviewServiceEnabled(true);
        try {
            ResponseEntity<List<BusSchedule>> res = busController.searchBuses(origin, dest, travelDate);
            assertEquals(200, res.getStatusCode().value());
            List<BusSchedule> list = res.getBody();
            assertNotNull(list);
            assertEquals(1, list.size());
            assertNull(list.get(0).getRating());
            assertEquals(0, list.get(0).getReviewCount());
        } finally {
            busController.setReviewServiceEnabled(false);
        }
    }

    @Test
    void testGetBusReviews_ReturnsAggregatedSanitizedList() {
        Bus bus = busRepository.save(Bus.builder().operatorId(504L).busNumber("AP-REV-104").busType("Sleeper").totalSeats(30).build());
        scheduleRepository.save(BusSchedule.builder()
                .operatorId(504L).busId(bus.getId()).origin("A").destination("B")
                .travelDate(LocalDate.now().plusDays(2)).departureTime("19:00").arrivalTime("03:00").fare(750.0).availableSeats(10).build());

        RestTemplate mockRt = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.createServer(mockRt);
        server.expect(requestTo("http://localhost:8087/api/reviews/service/BUS/by-targets"))
                .andExpect(method(POST))
                .andRespond(withSuccess("[{\"id\":6,\"customerName\":\"Sravan\",\"rating\":4,\"comment\":\"Clean seats\",\"verifiedTrip\":true}]", APPLICATION_JSON));

        busController.setReviewRestTemplate(mockRt);
        busController.setReviewServiceEnabled(true);
        try {
            ResponseEntity<?> res = busController.getBusReviews(bus.getId());
            assertEquals(200, res.getStatusCode().value());
            assertTrue(res.getBody() instanceof List<?>);
            List<?> items = (List<?>) res.getBody();
            assertEquals(1, items.size());
            @SuppressWarnings("unchecked")
            Map<String, Object> first = (Map<String, Object>) items.get(0);
            assertEquals("Sravan", first.get("customerName"));
            assertEquals(4, ((Number) first.get("rating")).intValue());
            server.verify();
        } finally {
            busController.setReviewServiceEnabled(false);
        }
    }
}
