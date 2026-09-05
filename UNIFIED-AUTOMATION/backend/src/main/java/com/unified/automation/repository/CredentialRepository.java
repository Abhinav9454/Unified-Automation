package com.unified.automation.repository;

import com.unified.automation.entity.Credential;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CredentialRepository extends JpaRepository<Credential, Long> {

    List<Credential> findByOrganizationIdOrderByCreatedAtDesc(Long organizationId);

    Optional<Credential> findByOrganizationIdAndNameAndActiveTrue(Long organizationId, String name);
}
