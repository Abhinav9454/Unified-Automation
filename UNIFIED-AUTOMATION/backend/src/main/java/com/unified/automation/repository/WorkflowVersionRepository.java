package com.unified.automation.repository;

import com.unified.automation.entity.WorkflowVersion;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface WorkflowVersionRepository extends MongoRepository<WorkflowVersion, Long> {

    List<WorkflowVersion> findByWorkflowIdOrderByVersionNumberDesc(Long workflowId);

    Optional<WorkflowVersion> findByWorkflowIdAndVersionNumber(Long workflowId, Integer versionNumber);

    Optional<WorkflowVersion> findTopByWorkflowIdOrderByVersionNumberDesc(Long workflowId);
}
