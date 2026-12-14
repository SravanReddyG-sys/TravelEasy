package com.traveleasy.traveller.controller;

import com.traveleasy.traveller.dto.CoTravellerDto;
import com.traveleasy.traveller.dto.CoTravellerRequest;
import com.traveleasy.traveller.security.TravellerPrincipal;
import com.traveleasy.traveller.service.CoTravellerService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/traveller/co-travellers")
@RequiredArgsConstructor
public class CoTravellerController {

    private final CoTravellerService coTravellerService;

    @GetMapping
    public ResponseEntity<List<CoTravellerDto>> listCoTravellers(@AuthenticationPrincipal TravellerPrincipal principal) {
        return ResponseEntity.ok(coTravellerService.listCoTravellers(principal));
    }

    @PostMapping
    public ResponseEntity<CoTravellerDto> createCoTraveller(@AuthenticationPrincipal TravellerPrincipal principal,
                                                            @RequestBody CoTravellerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(coTravellerService.createCoTraveller(principal, request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CoTravellerDto> updateCoTraveller(@AuthenticationPrincipal TravellerPrincipal principal,
                                                            @PathVariable Long id,
                                                            @RequestBody CoTravellerRequest request) {
        return ResponseEntity.ok(coTravellerService.updateCoTraveller(principal, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteCoTraveller(@AuthenticationPrincipal TravellerPrincipal principal,
                                                                 @PathVariable Long id) {
        coTravellerService.deleteCoTraveller(principal, id);
        return ResponseEntity.ok(Map.of("message", "Co-traveller removed successfully"));
    }
}
