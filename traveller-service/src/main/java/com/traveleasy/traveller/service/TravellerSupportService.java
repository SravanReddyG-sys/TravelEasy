package com.traveleasy.traveller.service;

import com.traveleasy.traveller.dto.CreateSupportTicketRequest;
import com.traveleasy.traveller.dto.SupportTicketDto;
import com.traveleasy.traveller.model.SupportTicket;
import com.traveleasy.traveller.repository.SupportTicketRepository;
import com.traveleasy.traveller.security.TravellerPrincipal;
import com.traveleasy.traveller.util.TravellerValidationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TravellerSupportService {

    private static final Set<String> ALLOWED_CATEGORIES = Set.of(
            "BOOKING", "CANCELLATION", "PAYMENT", "REFUND", "GENERAL"
    );

    private final SupportTicketRepository supportTicketRepository;

    public List<SupportTicketDto> getTickets(TravellerPrincipal principal) {
        return supportTicketRepository.findByUserIdOrderByCreatedAtDesc(principal.getUserId())
                .stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Transactional
    public SupportTicketDto createTicket(TravellerPrincipal principal, CreateSupportTicketRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Support ticket details are required.");
        }
        String subject = TravellerValidationUtil.normalizeOptionalText(request.getSubject());
        String message = TravellerValidationUtil.normalizeOptionalText(request.getMessage());
        if (subject == null) {
            throw new IllegalArgumentException("Please enter a subject for your support ticket.");
        }
        if (subject.length() > 160) {
            throw new IllegalArgumentException("Subject must be 160 characters or fewer.");
        }
        if (message == null) {
            throw new IllegalArgumentException("Please describe your issue in the message field.");
        }
        if (message.length() > 2000) {
            throw new IllegalArgumentException("Message must be 2000 characters or fewer.");
        }

        String rawCategory = TravellerValidationUtil.normalizeOptionalText(request.getCategory());
        String category = rawCategory != null ? rawCategory.toUpperCase(Locale.ROOT) : "GENERAL";
        if (!ALLOWED_CATEGORIES.contains(category)) {
            throw new IllegalArgumentException("Invalid ticket category. Allowed: Booking, Cancellation, Payment, Refund, General.");
        }

        String bookingRef = TravellerValidationUtil.normalizeOptionalText(request.getBookingRef());
        if (bookingRef != null && bookingRef.length() > 64) {
            bookingRef = bookingRef.substring(0, 64);
        }

        String ref = "TKT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        LocalDateTime now = LocalDateTime.now();

        SupportTicket ticket = SupportTicket.builder()
                .userId(principal.getUserId())
                .ticketRef(ref)
                .category(category)
                .bookingRef(bookingRef)
                .subject(subject)
                .message(message)
                .status("OPEN")
                .createdAt(now)
                .updatedAt(now)
                .build();

        return mapToDto(supportTicketRepository.save(ticket));
    }

    @Transactional
    public SupportTicketDto closeTicket(TravellerPrincipal principal, Long ticketId) {
        SupportTicket ticket = supportTicketRepository.findByIdAndUserId(ticketId, principal.getUserId())
                .orElseThrow(() -> new NoSuchElementException("Support ticket not found."));

        if (!"CLOSED".equalsIgnoreCase(ticket.getStatus())) {
            ticket.setStatus("CLOSED");
            ticket.setUpdatedAt(LocalDateTime.now());
            ticket = supportTicketRepository.save(ticket);
        }
        return mapToDto(ticket);
    }

    private SupportTicketDto mapToDto(SupportTicket t) {
        return SupportTicketDto.builder()
                .id(t.getId())
                .userId(t.getUserId())
                .ticketRef(t.getTicketRef())
                .category(t.getCategory())
                .bookingRef(t.getBookingRef())
                .subject(t.getSubject())
                .message(t.getMessage())
                .status(t.getStatus())
                .createdAt(t.getCreatedAt())
                .updatedAt(t.getUpdatedAt())
                .build();
    }
}
