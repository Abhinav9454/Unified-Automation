package com.unified.automation.repository;

import com.unified.automation.entity.ApprovalRequest;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ApprovalRequestRepository extends MongoRepository<ApprovalRequest, Long> {

    List<ApprovalRequest> findByWorkflowOrganizationIdOrderByCreatedAtDesc(Long organizationId);

    List<ApprovalRequest> findAllByOrderByCreatedAtDesc();

    long countByStatus(String status);

    long countByWorkflowOrganizationIdAndStatus(Long organizationId, String status);
}
