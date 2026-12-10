package com.ticketnest.api.repository;

import com.ticketnest.api.entity.TicketCategory;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TicketRepository extends JpaRepository<TicketCategory, String> {

    List<TicketCategory> findByEventId(String eventId);

    Optional<TicketCategory> findByIdAndEventId(String id, String eventId);

    boolean existsByEventIdAndNameIgnoreCase(String eventId, String name);

    boolean existsByEventIdAndNameIgnoreCaseAndIdNot(String eventId, String name, String id);

    @Modifying
    @Query("""
            UPDATE TicketCategory t
            SET t.used = t.used + 1
            WHERE t.id = :ticketId
              AND t.event.id = :eventId
              AND t.closed = false
              AND t.used < t.capacity
              AND :today BETWEEN t.startDate AND t.endDate
            """)
    int reserveSeat(@Param("ticketId") String ticketId, @Param("eventId") String eventId, @Param("today") LocalDate today);

    @Modifying
    @Query("""
            UPDATE TicketCategory t
            SET t.used = CASE WHEN t.used > 0 THEN t.used - 1 ELSE 0 END
            WHERE t.id = :ticketId
              AND t.event.id = :eventId
            """)
    int releaseSeat(@Param("ticketId") String ticketId, @Param("eventId") String eventId);
}
