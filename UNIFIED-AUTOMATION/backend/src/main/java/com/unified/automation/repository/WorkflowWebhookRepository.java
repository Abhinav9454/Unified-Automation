package com.unified.automation.repository;

import com.unified.automation.entity.WorkflowWebhook;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface WorkflowWebhookRepository extends MongoRepository<WorkflowWebhook, Long> {

    Optional<WorkflowWebhook> findByWorkflowId(Long workflowId);

    Optional<WorkflowWebhook> findByTokenAndActiveTrue(String token);
}
