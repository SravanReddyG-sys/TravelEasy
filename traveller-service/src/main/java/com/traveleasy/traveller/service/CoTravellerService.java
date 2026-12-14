package com.traveleasy.traveller.service;

import com.traveleasy.traveller.dto.CoTravellerDto;
import com.traveleasy.traveller.dto.CoTravellerRequest;
import com.traveleasy.traveller.model.CoTraveller;
import com.traveleasy.traveller.repository.CoTravellerRepository;
import com.traveleasy.traveller.security.TravellerPrincipal;
import com.traveleasy.traveller.util.TravellerValidationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
public class CoTravellerService {

    private final CoTravellerRepository coTravellerRepository;

    @Transactional(readOnly = true)
    public List<CoTravellerDto> listCoTravellers(TravellerPrincipal principal) {
        return coTravellerRepository.findByUserIdOrderByCreatedAtAsc(principal.getUserId())
                .stream()
                .map(this::mapToDto)
                .toList();
    }

    @Transactional
    public CoTravellerDto createCoTraveller(TravellerPrincipal principal, CoTravellerRequest request) {
        CoTraveller entity = CoTraveller.builder()
                .userId(principal.getUserId())
                .build();
        applyValidatedFields(entity, request);
        LocalDateTime now = LocalDateTime.now();
        entity.setCreatedAt(now);
        entity.setUpdatedAt(now);
        return mapToDto(coTravellerRepository.save(entity));
    }

    @Transactional
    public CoTravellerDto updateCoTraveller(TravellerPrincipal principal, Long id, CoTravellerRequest request) {
        CoTraveller entity = coTravellerRepository.findByIdAndUserId(id, principal.getUserId())
                .orElseThrow(() -> new NoSuchElementException("Co-traveller not found."));
        applyValidatedFields(entity, request);
        entity.setUpdatedAt(LocalDateTime.now());
        return mapToDto(coTravellerRepository.save(entity));
    }

    @Transactional
    public void deleteCoTraveller(TravellerPrincipal principal, Long id) {
        CoTraveller entity = coTravellerRepository.findByIdAndUserId(id, principal.getUserId())
                .orElseThrow(() -> new NoSuchElementException("Co-traveller not found."));
        coTravellerRepository.delete(entity);
    }

    private void applyValidatedFields(CoTraveller entity, CoTravellerRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Co-traveller details are required.");
        }
        String fullName = TravellerValidationUtil.normalizeOptionalText(request.getFullName());
        if (fullName == null) {
            throw new IllegalArgumentException("Co-traveller full name is required.");
        }

        TravellerValidationUtil.validateDateOfBirthNotFuture(request.getDateOfBirth(), "Co-traveller date of birth");

        Integer computedAge;
        if (request.getDateOfBirth() != null) {
            computedAge = Period.between(request.getDateOfBirth(), LocalDate.now()).getYears();
        } else {
            computedAge = request.getAge();
        }
        if (computedAge == null || computedAge < 0 || computedAge > 120) {
            throw new IllegalArgumentException("Co-traveller date of birth or valid age (0-120) is required.");
        }

        String gender = TravellerValidationUtil.canonicalizeGender(request.getGender());
        if (gender == null) {
            throw new IllegalArgumentException("Co-traveller gender is required.");
        }

        String relationship = TravellerValidationUtil.normalizeOptionalText(request.getRelationship());
        if (relationship != null) {
            relationship = relationship.toUpperCase(Locale.ROOT);
        }

        String idProofType = TravellerValidationUtil.canonicalizeIdProofType(request.getIdProofType());
        String idProofNumber = TravellerValidationUtil.validateAndNormalizeIdProofNumber(idProofType, request.getIdProofNumber());
        if (idProofType == null) {
            idProofNumber = null;
        }

        entity.setFullName(fullName);
        entity.setDateOfBirth(request.getDateOfBirth());
        entity.setAge(computedAge);
        entity.setGender(gender);
        entity.setRelationship(relationship);
        entity.setIdProofType(idProofType);
        entity.setIdProofNumber(idProofNumber);
    }

    private CoTravellerDto mapToDto(CoTraveller entity) {
        int displayAge = entity.getDateOfBirth() != null
                ? Period.between(entity.getDateOfBirth(), LocalDate.now()).getYears()
                : (entity.getAge() != null ? entity.getAge() : 0);

        return CoTravellerDto.builder()
                .id(entity.getId())
                .userId(entity.getUserId())
                .fullName(entity.getFullName())
                .dateOfBirth(entity.getDateOfBirth())
                .age(displayAge)
                .gender(entity.getGender())
                .relationship(entity.getRelationship())
                .idProofType(entity.getIdProofType())
                .idProofNumber(entity.getIdProofNumber())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .build();
    }
}
