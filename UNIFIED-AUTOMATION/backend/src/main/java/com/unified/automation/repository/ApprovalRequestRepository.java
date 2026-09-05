package com.unified.automation.repository;

import com.unified.automation.entity.ApprovalRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ApprovalRequestRepository extends JpaRepository<ApprovalRequest, Long> {

    List<ApprovalRequest> findByWorkflowOrganizationIdOrderByCreatedAtDesc(Long organizationId);
}
