package com.ticketnest.api.repository;

import com.ticketnest.api.entity.UserAccount;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserAccountRepository extends JpaRepository<UserAccount, String> {
    Optional<UserAccount> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    List<UserAccount> findByOrganizationIdOrderByCreatedAtAsc(String organizationId);
    Optional<UserAccount> findByIdAndOrganizationId(String id, String organizationId);

    @Query("SELECT u FROM UserAccount u LEFT JOIN FETCH u.organization WHERE u.id = :id")
    Optional<UserAccount> findWithOrganizationById(@Param("id") String id);
}
