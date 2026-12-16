package com.traveleasy.hotel;

import com.traveleasy.hotel.controller.HotelController;
import com.traveleasy.hotel.dto.HotelPublicDto;
import com.traveleasy.hotel.model.HotelProperty;
import com.traveleasy.hotel.model.RoomType;
import com.traveleasy.hotel.repository.HotelPropertyRepository;
import com.traveleasy.hotel.repository.RoomTypeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

@SpringBootTest
public class HotelReviewHydrationTest {

    @Autowired
    private HotelController hotelController;

    @Autowired
    private HotelPropertyRepository hotelRepository;

    @Autowired
    private RoomTypeRepository roomTypeRepository;

    private HotelProperty createActiveHotelWithRoom(String name, String city, int starRating, double basePrice) {
        HotelProperty hotel = new HotelProperty();
        hotel.setName(name);
        hotel.setCity(city);
        hotel.setAddress("123 Marine Drive");
        hotel.setStatus("ACTIVE");
        hotel.setPropertyType("Hotel");
        hotel.setStarRating(starRating);
        hotel = hotelRepository.save(hotel);

        RoomType rt = new RoomType();
        rt.setHotelId(hotel.getId());
        rt.setRoomTypeName("Deluxe Room");
        rt.setPricePerNight(basePrice);
        rt.setTotalRooms(5);
        rt.setAvailableRooms(5);
        rt.setMaxOccupancy(2);
        rt.setStatus("ACTIVE");
        roomTypeRepository.save(rt);

        return hotel;
    }

    @Test
    void testSearchHotels_HydratesRealGuestRatingsAndLeavesUnreviewedNull() {
        String city = "HydrateCity_" + UUID.randomUUID().toString().substring(0, 8);
        HotelProperty reviewedHotel = createActiveHotelWithRoom("Grand Pearl", city, 5, 4500.0);
        HotelProperty newHotel = createActiveHotelWithRoom("Harbor Inn", city, 3, 2200.0);

        RestTemplate mockRt = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.createServer(mockRt);
        server.expect(requestTo("http://localhost:8087/api/reviews/service/HOTEL/batch-summary"))
                .andExpect(method(POST))
                .andRespond(withSuccess("{\"" + reviewedHotel.getId() + "\":{\"averageRating\":4.6,\"reviewCount\":3}}", APPLICATION_JSON));

        LocalDate checkIn = LocalDate.now().plusDays(3);
        LocalDate checkOut = checkIn.plusDays(1);

        hotelController.setReviewRestTemplate(mockRt);
        hotelController.setReviewServiceEnabled(true);
        try {
            ResponseEntity<List<HotelPublicDto>> res = hotelController.searchHotels(city, checkIn, checkOut, 1, 2);
            assertEquals(200, res.getStatusCode().value());
            List<HotelPublicDto> list = res.getBody();
            assertNotNull(list);
            assertEquals(2, list.size());

            HotelPublicDto rated = list.stream().filter(h -> h.getId().equals(reviewedHotel.getId())).findFirst().orElseThrow();
            HotelPublicDto unreviewed = list.stream().filter(h -> h.getId().equals(newHotel.getId())).findFirst().orElseThrow();

            assertEquals(5, rated.getStarRating());
            assertEquals(4.6, rated.getGuestRating());
            assertEquals(3, rated.getReviewCount());

            assertEquals(3, unreviewed.getStarRating());
            assertNull(unreviewed.getGuestRating());
            assertEquals(0, unreviewed.getReviewCount());
            server.verify();
        } finally {
            hotelController.setReviewServiceEnabled(false);
        }
    }

    @Test
    void testSearchHotels_WhenReviewServiceFails_ReturnsResultsWithUnratedFallback() {
        String city = "FallbackCity_" + UUID.randomUUID().toString().substring(0, 8);
        HotelProperty hotel = createActiveHotelWithRoom("Coastline Stay", city, 4, 3000.0);

        RestTemplate mockRt = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.createServer(mockRt);
        server.expect(requestTo("http://localhost:8087/api/reviews/service/HOTEL/batch-summary"))
                .andRespond(withServerError());

        LocalDate checkIn = LocalDate.now().plusDays(4);
        LocalDate checkOut = checkIn.plusDays(1);

        hotelController.setReviewRestTemplate(mockRt);
        hotelController.setReviewServiceEnabled(true);
        try {
            ResponseEntity<List<HotelPublicDto>> res = hotelController.searchHotels(city, checkIn, checkOut, 1, 2);
            assertEquals(200, res.getStatusCode().value());
            List<HotelPublicDto> list = res.getBody();
            assertNotNull(list);
            assertEquals(1, list.size());
            assertEquals(hotel.getId(), list.get(0).getId());
            assertNull(list.get(0).getGuestRating());
            assertEquals(0, list.get(0).getReviewCount());
            server.verify();
        } finally {
            hotelController.setReviewServiceEnabled(false);
        }
    }
}
