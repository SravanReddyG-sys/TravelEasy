package com.traveleasy.traveller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.traveleasy.traveller.client.BookingServiceClient;
import com.traveleasy.traveller.client.BookingSummaryDto;
import com.traveleasy.traveller.dto.AddFavouriteRequest;
import com.traveleasy.traveller.dto.CoTravellerRequest;
import com.traveleasy.traveller.dto.CreateSupportTicketRequest;
import com.traveleasy.traveller.dto.UpdatePreferenceRequest;
import com.traveleasy.traveller.dto.UpdateProfileRequest;
import com.traveleasy.traveller.model.TravellerProfile;
import com.traveleasy.traveller.repository.CoTravellerRepository;
import com.traveleasy.traveller.repository.SupportTicketRepository;
import com.traveleasy.traveller.repository.TravellerFavouriteRepository;
import com.traveleasy.traveller.repository.TravellerPreferenceRepository;
import com.traveleasy.traveller.repository.TravellerProfileRepository;
import com.traveleasy.traveller.security.JwtUtil;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:travellertestdb;DB_CLOSE_DELAY=-1;MODE=MySQL",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "jwt.secret=TravelEasySuperSecretKeyForJWTSigning12345678901234567890",
        "app.upload.dir=${java.io.tmpdir}/traveleasy-traveller-test-uploads"
})
public class TravellerSecurityAndEndpointsTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private BookingServiceClient bookingServiceClient;

    @Autowired
    private TravellerProfileRepository profileRepository;

    @Autowired
    private TravellerPreferenceRepository preferenceRepository;

    @Autowired
    private TravellerFavouriteRepository favouriteRepository;

    @Autowired
    private SupportTicketRepository supportTicketRepository;

    @Autowired
    private CoTravellerRepository coTravellerRepository;

    private final String SECRET = "TravelEasySuperSecretKeyForJWTSigning12345678901234567890";

    private String generateToken(Long userId, String email, String role, String fullName) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("userId", userId);
        claims.put("role", role);
        claims.put("fullName", fullName);

        return Jwts.builder()
                .setClaims(claims)
                .setSubject(email)
                .setIssuedAt(new Date(System.currentTimeMillis()))
                .setExpiration(new Date(System.currentTimeMillis() + 3600000))
                .signWith(Keys.hmacShaKeyFor(SECRET.getBytes()), SignatureAlgorithm.HS256)
                .compact();
    }

    @BeforeEach
    void setup() {
        coTravellerRepository.deleteAll();
        favouriteRepository.deleteAll();
        supportTicketRepository.deleteAll();
        preferenceRepository.deleteAll();
        profileRepository.deleteAll();
    }

    @Test
    void testPublicHealthEndpoint() throws Exception {
        mockMvc.perform(get("/api/traveller/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("traveller-service"));
    }

    @Test
    void testUnauthenticatedAccessRejected() throws Exception {
        mockMvc.perform(get("/api/traveller/profile"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/traveller/dashboard"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/traveller/favourites"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testNonCustomerRoleForbidden() throws Exception {
        String operatorToken = generateToken(2L, "operator@traveleasy.com", "ROLE_BUS_OPERATOR", "Bus Operator");

        mockMvc.perform(get("/api/traveller/profile")
                        .header("Authorization", "Bearer " + operatorToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void testProfileLifecycle() throws Exception {
        String token = generateToken(4L, "customer@traveleasy.com", "ROLE_CUSTOMER", "John Doe");

        // 1. Initial profile fetch
        mockMvc.perform(get("/api/traveller/profile")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(4))
                .andExpect(jsonPath("$.email").value("customer@traveleasy.com"))
                .andExpect(jsonPath("$.fullName").value("John Doe"));

        // 2. Update profile
        UpdateProfileRequest updateReq = UpdateProfileRequest.builder()
                .city("Vijayawada")
                .state("Andhra Pradesh")
                .address("12-34 MG Road")
                .pincode("520001")
                .emergencyContactName("Jane Doe")
                .emergencyContactPhone("+919876543210")
                .dateOfBirth(LocalDate.of(1995, 5, 20))
                .gender("MALE")
                .build();

        mockMvc.perform(put("/api/traveller/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.city").value("Vijayawada"))
                .andExpect(jsonPath("$.emergencyContactName").value("Jane Doe"))
                .andExpect(jsonPath("$.profileComplete").value(true));
    }

    @Test
    void testPreferencesLifecycle() throws Exception {
        String token = generateToken(4L, "customer@traveleasy.com", "ROLE_CUSTOMER", "John Doe");

        // 1. Fetch initial preferences
        mockMvc.perform(get("/api/traveller/preferences")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seatPreference").value("WINDOW"));

        // 2. Update preferences
        UpdatePreferenceRequest updateReq = UpdatePreferenceRequest.builder()
                .seatPreference("AISLE")
                .berthPreference("UPPER")
                .mealPreference("VEG")
                .emailNotifications(true)
                .smsNotifications(false)
                .build();

        mockMvc.perform(put("/api/traveller/preferences")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seatPreference").value("AISLE"))
                .andExpect(jsonPath("$.berthPreference").value("UPPER"))
                .andExpect(jsonPath("$.smsNotifications").value(false));
    }

    @Test
    void testFavouritesLifecycle() throws Exception {
        String token = generateToken(4L, "customer@traveleasy.com", "ROLE_CUSTOMER", "John Doe");

        // 1. Add favourite
        AddFavouriteRequest addReq = AddFavouriteRequest.builder()
                .itemType("BUS")
                .itemId(101L)
                .title("GSR Travels")
                .subtitle("Vijayawada to Hyderabad")
                .metadataJson("{\"fare\":650}")
                .build();

        String res = mockMvc.perform(post("/api/traveller/favourites")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(addReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("GSR Travels"))
                .andReturn().getResponse().getContentAsString();

        Map<?, ?> favMap = objectMapper.readValue(res, Map.class);
        Long favId = Long.valueOf(favMap.get("id").toString());

        // 2. List favourites
        mockMvc.perform(get("/api/traveller/favourites")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        // 3. Delete favourite
        mockMvc.perform(delete("/api/traveller/favourites/" + favId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // Verify empty list
        mockMvc.perform(get("/api/traveller/favourites")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void testSupportTicketCreation() throws Exception {
        String token = generateToken(4L, "customer@traveleasy.com", "ROLE_CUSTOMER", "John Doe");
        String otherToken = generateToken(10L, "other-support@traveleasy.com", "ROLE_CUSTOMER", "Other Customer");

        // Blank message rejected -> 400
        CreateSupportTicketRequest invalidReq = CreateSupportTicketRequest.builder()
                .category("BOOKING")
                .subject("Missing message")
                .message("   ")
                .build();
        mockMvc.perform(post("/api/traveller/support/tickets")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidReq)))
                .andExpect(status().isBadRequest());

        CreateSupportTicketRequest ticketReq = CreateSupportTicketRequest.builder()
                .category("BOOKING")
                .bookingRef("BKG-9001")
                .subject("Need change in boarding point")
                .message("Please change boarding point to Benz Circle")
                .build();

        String createdJson = mockMvc.perform(post("/api/traveller/support/tickets")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ticketReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ticketRef").isNotEmpty())
                .andExpect(jsonPath("$.bookingRef").value("BKG-9001"))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andReturn().getResponse().getContentAsString();

        Long ticketId = objectMapper.readTree(createdJson).get("id").asLong();

        mockMvc.perform(get("/api/traveller/support/tickets")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        // Cross-user close rejected -> 404
        mockMvc.perform(patch("/api/traveller/support/tickets/" + ticketId + "/close")
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isNotFound());

        // Owner closes ticket -> 200 CLOSED
        mockMvc.perform(patch("/api/traveller/support/tickets/" + ticketId + "/close")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));
    }

    @Test
    void testDashboardAggregation() throws Exception {
        String token = generateToken(4L, "customer@traveleasy.com", "ROLE_CUSTOMER", "John Doe");

        List<BookingSummaryDto> mockBookings = List.of(
                BookingSummaryDto.builder()
                        .id(1L)
                        .bookingRef("BKG-1111")
                        .customerId(4L)
                        .serviceType("BUS")
                        .serviceTitle("GSR Travels")
                        .status("CONFIRMED")
                        .totalAmount(650.0)
                        .build(),
                BookingSummaryDto.builder()
                        .id(2L)
                        .bookingRef("BKG-2222")
                        .customerId(4L)
                        .serviceType("HOTEL")
                        .serviceTitle("Novotel")
                        .status("CANCELLED")
                        .totalAmount(3500.0)
                        .build()
        );

        when(bookingServiceClient.getCustomerBookings(eq(4L), any())).thenReturn(mockBookings);

        mockMvc.perform(get("/api/traveller/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(4))
                .andExpect(jsonPath("$.totalBookings").value(2))
                .andExpect(jsonPath("$.confirmedBookings").value(1))
                .andExpect(jsonPath("$.cancelledBookings").value(1))
                .andExpect(jsonPath("$.recentBookings.length()").value(2));
    }

    @Test
    void testMultipleDestinationFavouritesWithZeroItemIdAndTitleDeduplication() throws Exception {
        String token = generateToken(5L, "dest@traveleasy.com", "ROLE_CUSTOMER", "Priya Nair");

        AddFavouriteRequest goaReq = AddFavouriteRequest.builder()
                .itemType("DESTINATION")
                .itemId(0L)
                .title("Goa")
                .subtitle("Beaches, Nightlife")
                .build();

        AddFavouriteRequest ootyReq = AddFavouriteRequest.builder()
                .itemType("DESTINATION")
                .itemId(0L)
                .title("Ooty")
                .subtitle("Hills, Tea Gardens")
                .build();

        AddFavouriteRequest duplicateGoaReq = AddFavouriteRequest.builder()
                .itemType("DESTINATION")
                .itemId(0L)
                .title("goa")
                .subtitle("Beaches, Nightlife")
                .build();

        mockMvc.perform(post("/api/traveller/favourites")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(goaReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Goa"));

        mockMvc.perform(post("/api/traveller/favourites")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ootyReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Ooty"));

        // Saving Goa again (even lowercase) should return existing Goa without creating a 3rd entry
        mockMvc.perform(post("/api/traveller/favourites")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicateGoaReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Goa"));

        mockMvc.perform(get("/api/traveller/favourites")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void testExtendedProfileValidationAndIdProofFormats() throws Exception {
        String token = generateToken(6L, "ananya@traveleasy.com", "ROLE_CUSTOMER", "Ananya Rao");

        // Invalid Aadhaar -> 400
        UpdateProfileRequest badAadhaar = UpdateProfileRequest.builder()
                .idProofType("AADHAAR")
                .idProofNumber("12345")
                .build();
        mockMvc.perform(put("/api/traveller/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badAadhaar)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Aadhaar number must be exactly 12 digits."));

        // Invalid PAN -> 400
        UpdateProfileRequest badPan = UpdateProfileRequest.builder()
                .idProofType("PAN")
                .idProofNumber("BAD123")
                .build();
        mockMvc.perform(put("/api/traveller/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badPan)))
                .andExpect(status().isBadRequest());

        // Invalid Indian Mobile -> 400
        UpdateProfileRequest badMobile = UpdateProfileRequest.builder()
                .mobileNumber("1234567890")
                .build();
        mockMvc.perform(put("/api/traveller/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badMobile)))
                .andExpect(status().isBadRequest());

        // Valid full extended profile -> 200 OK & normalized fields
        UpdateProfileRequest valid = UpdateProfileRequest.builder()
                .dateOfBirth(LocalDate.of(1996, 8, 15))
                .gender("FEMALE")
                .nationality("Indian")
                .locality("Benz Circle, MG Road")
                .city("Vijayawada")
                .state("Andhra Pradesh")
                .pincode("520010")
                .mobileNumber("9876543210")
                .emergencyContactName("Ramesh Rao")
                .emergencyContactPhone("+91 9123456789")
                .idProofType("PAN")
                .idProofNumber("abcde1234f")
                .build();

        mockMvc.perform(put("/api/traveller/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(valid)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Ananya Rao"))
                .andExpect(jsonPath("$.email").value("ananya@traveleasy.com"))
                .andExpect(jsonPath("$.nationality").value("Indian"))
                .andExpect(jsonPath("$.locality").value("Benz Circle, MG Road"))
                .andExpect(jsonPath("$.mobileNumber").value("+919876543210"))
                .andExpect(jsonPath("$.emergencyContactPhone").value("+919123456789"))
                .andExpect(jsonPath("$.idProofType").value("PAN"))
                .andExpect(jsonPath("$.idProofNumber").value("ABCDE1234F"))
                .andExpect(jsonPath("$.profileCompletionPercentage").value(95));
    }

    @Test
    void testProfilePictureUploadServeDeleteAndValidation() throws Exception {
        String token = generateToken(7L, "photo@traveleasy.com", "ROLE_CUSTOMER", "Vikram Sen");

        // Oversized > 1 MB -> 400
        byte[] tooLarge = new byte[1_048_577];
        tooLarge[0] = (byte) 0x89;
        tooLarge[1] = 0x50;
        tooLarge[2] = 0x4E;
        tooLarge[3] = 0x47;
        MockMultipartFile oversizedFile = new MockMultipartFile(
                "file", "big.png", "image/png", tooLarge);

        mockMvc.perform(multipart("/api/traveller/profile/picture")
                        .file(oversizedFile)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Profile picture must not exceed 1 MB."));

        // Invalid MIME / non-image -> 400
        MockMultipartFile textFile = new MockMultipartFile(
                "file", "notes.txt", "text/plain", "hello".getBytes());
        mockMvc.perform(multipart("/api/traveller/profile/picture")
                        .file(textFile)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());

        // Valid PNG <= 1 MB -> 200 OK & public GET works without token -> DELETE removes it
        byte[] validPng = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x01};
        MockMultipartFile pngFile = new MockMultipartFile(
                "file", "avatar.png", "image/png", validPng);

        String uploadResponse = mockMvc.perform(multipart("/api/traveller/profile/picture")
                        .file(pngFile)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profilePictureUrl").isNotEmpty())
                .andReturn().getResponse().getContentAsString();

        String pictureUrl = objectMapper.readTree(uploadResponse).get("profilePictureUrl").asText();

        // Public <img src> fetch without Authorization header
        mockMvc.perform(get(pictureUrl))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG));

        // Delete picture
        mockMvc.perform(delete("/api/traveller/profile/picture")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profilePictureUrl").doesNotExist());

        mockMvc.perform(get(pictureUrl))
                .andExpect(status().isNotFound());
    }

    @Test
    void testBusAndHotelPreferencesAndCoTravellerLifecycle() throws Exception {
        String tokenA = generateToken(8L, "fam@traveleasy.com", "ROLE_CUSTOMER", "Meera Iyer");
        String tokenB = generateToken(9L, "other@traveleasy.com", "ROLE_CUSTOMER", "Other User");

        // Bus + Hotel + Settings preferences update
        UpdatePreferenceRequest prefReq = UpdatePreferenceRequest.builder()
                .seatPreference("WINDOW")
                .berthPreference("LOWER")
                .busTypePreference("SLEEPER")
                .busAcPreference("AC")
                .hotelRoomTypePreference("DELUXE")
                .hotelBedPreference("KING")
                .hotelMealPreference("BREAKFAST_INCLUDED")
                .nonSmokingRoom(true)
                .tripRemindersEnabled(false)
                .inAppNotificationsEnabled(true)
                .promotionalEmailsEnabled(true)
                .timeFormat("24H")
                .defaultDashboardTab("hotel")
                .autoFillCheckout(false)
                .maskIdProofsByDefault(false)
                .build();

        mockMvc.perform(put("/api/traveller/preferences")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(prefReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.busTypePreference").value("SLEEPER"))
                .andExpect(jsonPath("$.busAcPreference").value("AC"))
                .andExpect(jsonPath("$.hotelRoomTypePreference").value("DELUXE"))
                .andExpect(jsonPath("$.hotelMealPreference").value("BREAKFAST_INCLUDED"))
                .andExpect(jsonPath("$.tripRemindersEnabled").value(false))
                .andExpect(jsonPath("$.timeFormat").value("24H"))
                .andExpect(jsonPath("$.defaultDashboardTab").value("hotel"))
                .andExpect(jsonPath("$.autoFillCheckout").value(false))
                .andExpect(jsonPath("$.maskIdProofsByDefault").value(false));

        // Invalid timeFormat -> 400 Bad Request
        UpdatePreferenceRequest badPref = UpdatePreferenceRequest.builder().timeFormat("48H").build();
        mockMvc.perform(put("/api/traveller/preferences")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badPref)))
                .andExpect(status().isBadRequest());

        // Create Co-Traveller with DOB (auto age) + optional Voter ID
        CoTravellerRequest coReq = CoTravellerRequest.builder()
                .fullName("Aarav Iyer")
                .dateOfBirth(LocalDate.now().minusYears(10))
                .gender("MALE")
                .relationship("CHILD")
                .idProofType("VOTER_ID")
                .idProofNumber("abc1234567")
                .build();

        String createdJson = mockMvc.perform(post("/api/traveller/co-travellers")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(coReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fullName").value("Aarav Iyer"))
                .andExpect(jsonPath("$.age").value(10))
                .andExpect(jsonPath("$.relationship").value("CHILD"))
                .andExpect(jsonPath("$.idProofNumber").value("ABC1234567"))
                .andReturn().getResponse().getContentAsString();

        Long coId = objectMapper.readTree(createdJson).get("id").asLong();

        // Cross-user isolation check
        mockMvc.perform(delete("/api/traveller/co-travellers/" + coId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        // Owner update & list
        CoTravellerRequest updateCo = CoTravellerRequest.builder()
                .fullName("Aarav K Iyer")
                .dateOfBirth(LocalDate.now().minusYears(11))
                .gender("MALE")
                .relationship("CHILD")
                .build();

        mockMvc.perform(put("/api/traveller/co-travellers/" + coId)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateCo)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Aarav K Iyer"))
                .andExpect(jsonPath("$.age").value(11));

        mockMvc.perform(get("/api/traveller/co-travellers")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        mockMvc.perform(delete("/api/traveller/co-travellers/" + coId)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/traveller/co-travellers")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }
}
