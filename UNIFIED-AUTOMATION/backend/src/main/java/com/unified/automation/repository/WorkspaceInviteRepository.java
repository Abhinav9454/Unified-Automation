package com.unified.automation.repository;

import com.unified.automation.entity.WorkspaceInvite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WorkspaceInviteRepository extends JpaRepository<WorkspaceInvite, Long> {

    List<WorkspaceInvite> findByOrganizationIdOrderByCreatedAtDesc(Long organizationId);

    boolean existsByOrganizationIdAndEmailIgnoreCaseAndStatus(Long organizationId, String email, com.unified.automation.entity.WorkspaceInviteStatus status);
}
