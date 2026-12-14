package com.traveleasy.traveller.repository;

import com.traveleasy.traveller.model.CoTraveller;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CoTravellerRepository extends JpaRepository<CoTraveller, Long> {
    List<CoTraveller> findByUserIdOrderByCreatedAtAsc(Long userId);
    Optional<CoTraveller> findByIdAndUserId(Long id, Long userId);
}
