package com.unified.automation.repository;

import com.unified.automation.entity.WorkspaceInvite;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface WorkspaceInviteRepository extends MongoRepository<WorkspaceInvite, Long> {

    List<WorkspaceInvite> findByOrganizationIdOrderByCreatedAtDesc(Long organizationId);

    Optional<WorkspaceInvite> findByToken(String token);

    boolean existsByOrganizationIdAndEmailIgnoreCaseAndStatus(Long organizationId, String email, com.unified.automation.entity.WorkspaceInviteStatus status);
}
