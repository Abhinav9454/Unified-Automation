package com.unified.automation.repository;

import com.unified.automation.entity.WorkflowWebhook;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface WorkflowWebhookRepository extends JpaRepository<WorkflowWebhook, Long> {

    Optional<WorkflowWebhook> findByWorkflowId(Long workflowId);

    Optional<WorkflowWebhook> findByTokenAndActiveTrue(String token);
}
