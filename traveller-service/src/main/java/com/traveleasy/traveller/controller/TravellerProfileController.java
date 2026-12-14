package com.traveleasy.traveller.controller;

import com.traveleasy.traveller.dto.TravellerProfileDto;
import com.traveleasy.traveller.dto.UpdateProfileRequest;
import com.traveleasy.traveller.security.TravellerPrincipal;
import com.traveleasy.traveller.service.ProfilePictureStorageService;
import com.traveleasy.traveller.service.TravellerProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Locale;

@RestController
@RequestMapping("/api/traveller/profile")
@RequiredArgsConstructor
public class TravellerProfileController {

    private final TravellerProfileService profileService;
    private final ProfilePictureStorageService pictureStorageService;

    @GetMapping
    public ResponseEntity<TravellerProfileDto> getProfile(@AuthenticationPrincipal TravellerPrincipal principal) {
        return ResponseEntity.ok(profileService.getProfile(principal));
    }

    @PutMapping
    public ResponseEntity<TravellerProfileDto> updateProfile(@AuthenticationPrincipal TravellerPrincipal principal,
                                                            @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(profileService.updateProfile(principal, request));
    }

    @PostMapping("/picture")
    public ResponseEntity<TravellerProfileDto> uploadProfilePicture(@AuthenticationPrincipal TravellerPrincipal principal,
                                                                    @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(profileService.uploadProfilePicture(principal, file));
    }

    @DeleteMapping("/picture")
    public ResponseEntity<TravellerProfileDto> deleteProfilePicture(@AuthenticationPrincipal TravellerPrincipal principal) {
        return ResponseEntity.ok(profileService.deleteProfilePicture(principal));
    }

    @GetMapping("/picture/{filename:.+}")
    public ResponseEntity<Resource> getProfilePicture(@PathVariable String filename) {
        Resource resource = pictureStorageService.loadAsResource(filename);
        String lower = filename.toLowerCase(Locale.ROOT);
        MediaType mediaType = MediaType.IMAGE_JPEG;
        if (lower.endsWith(".png")) {
            mediaType = MediaType.IMAGE_PNG;
        } else if (lower.endsWith(".webp")) {
            mediaType = MediaType.parseMediaType("image/webp");
        }
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=86400")
                .body(resource);
    }
}
