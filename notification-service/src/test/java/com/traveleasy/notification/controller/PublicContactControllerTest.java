package com.traveleasy.notification.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.traveleasy.notification.model.ContactInquiry;
import com.traveleasy.notification.repository.ContactInquiryRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class PublicContactControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private ContactInquiryRepository contactInquiryRepository;

    @Test
    @DisplayName("POST /api/notifications/public/contact - Valid public inquiry succeeds without auth")
    void submitInquiry_ValidRequest_ReturnsCreatedWithReferenceCode() throws Exception {
        when(contactInquiryRepository.save(any(ContactInquiry.class))).thenAnswer(inv -> {
            ContactInquiry saved = inv.getArgument(0);
            saved.setId(42L);
            if (saved.getCreatedAt() == null) {
                saved.setCreatedAt(LocalDateTime.now());
            }
            return saved;
        });

        mockMvc.perform(post("/api/notifications/public/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Ananya Sharma",
                                "email", "Ananya@Example.com",
                                "phone", "+91 9876543210",
                                "category", "booking",
                                "subject", "Need boarding point clarification",
                                "message", "Could you confirm the exact pickup landmark in Bengaluru Silk Board?"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("RECEIVED"))
                .andExpect(jsonPath("$.category").value("BOOKING"))
                .andExpect(jsonPath("$.referenceCode").value(org.hamcrest.Matchers.startsWith("INQ-")))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    @DisplayName("POST /api/notifications/public/contact - Invalid email returns 400 Bad Request")
    void submitInquiry_InvalidEmail_Returns400() throws Exception {
        mockMvc.perform(post("/api/notifications/public/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Ravi Kumar",
                                "email", "not-an-email",
                                "subject", "Refund timeline query",
                                "message", "When will my cancelled bus refund reflect in my UPI account?"
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value("VALIDATION_ERROR"));
    }

    @Test
    @DisplayName("POST /api/notifications/public/contact - Short message returns 400 Bad Request")
    void submitInquiry_ShortMessage_Returns400() throws Exception {
        mockMvc.perform(post("/api/notifications/public/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Ravi Kumar",
                                "email", "ravi@example.com",
                                "subject", "Help needed",
                                "message", "Hi"
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value("VALIDATION_ERROR"));
    }
}
