package com.ticketnest.api.repository;

import com.ticketnest.api.entity.Event;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventRepository extends JpaRepository<Event, String> {
    List<Event> findByOrganizationIdOrderByEventDateAsc(String organizationId);
    Page<Event> findByOrganizationIdOrderByEventDateAsc(String organizationId, Pageable pageable);
    Optional<Event> findByIdAndOrganizationId(String id, String organizationId);
    Optional<Event> findBySlug(String slug);
    boolean existsBySlug(String slug);
    boolean existsBySlugAndIdNot(String slug, String id);
    long countByOrganizationId(String organizationId);
    List<Event> findByStatusAndOrganizationActiveTrueOrderByEventDateAsc(String status);
    List<Event> findAllByOrderByEventDateAsc();
    Page<Event> findAllByOrderByEventDateAsc(Pageable pageable);
}
