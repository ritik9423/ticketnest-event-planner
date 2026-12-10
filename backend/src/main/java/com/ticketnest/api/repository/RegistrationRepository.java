package com.ticketnest.api.repository;

import com.ticketnest.api.entity.Registration;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RegistrationRepository extends JpaRepository<Registration, String> {

    List<Registration> findByEventIdOrderByRegisteredAtDesc(String eventId);

    Page<Registration> findByEventIdOrderByRegisteredAtDesc(String eventId, Pageable pageable);

    List<Registration> findByEventOrganizationIdOrderByRegisteredAtDesc(String organizationId);

    Page<Registration> findByEventOrganizationIdOrderByRegisteredAtDesc(String organizationId, Pageable pageable);

    List<Registration> findAllByOrderByRegisteredAtDesc();

    Page<Registration> findAllByOrderByRegisteredAtDesc(Pageable pageable);

    Optional<Registration> findByIdAndEventId(String id, String eventId);

    Optional<Registration> findByRegistrationCode(String registrationCode);

    Optional<Registration> findByRegistrationCodeAndEventId(String registrationCode, String eventId);

    boolean existsByEventIdAndEmailIgnoreCase(String eventId, String email);

    boolean existsByTicketCategoryId(String ticketCategoryId);

    long countByEventIdAndStatus(String eventId, String status);

    long countByEventOrganizationId(String organizationId);

    void deleteByEventId(String eventId);
}
