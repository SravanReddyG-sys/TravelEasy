package com.traveleasy.notification.repository;

import com.traveleasy.notification.model.ContactInquiry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ContactInquiryRepository extends JpaRepository<ContactInquiry, Long> {
    Optional<ContactInquiry> findByReferenceCode(String referenceCode);
}
