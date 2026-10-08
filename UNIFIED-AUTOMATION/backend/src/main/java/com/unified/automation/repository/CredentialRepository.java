package com.unified.automation.repository;

import com.unified.automation.entity.Credential;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface CredentialRepository extends MongoRepository<Credential, Long> {

    List<Credential> findByOrganizationIdOrderByCreatedAtDesc(Long organizationId);

    Optional<Credential> findByOrganizationIdAndNameAndActiveTrue(Long organizationId, String name);
}
