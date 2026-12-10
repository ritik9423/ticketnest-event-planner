package com.ticketnest.api.repository;

import com.ticketnest.api.entity.Organization;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrganizationRepository extends JpaRepository<Organization, String> {
    boolean existsByIdAndActiveTrue(String id);
}
