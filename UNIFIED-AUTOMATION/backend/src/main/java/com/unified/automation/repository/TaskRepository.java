package com.unified.automation.repository;

import com.unified.automation.entity.Task;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface TaskRepository extends MongoRepository<Task, Long> {

    List<Task> findByWorkflowIdOrderByOrderIndexAsc(Long workflowId);

    long countByWorkflowOrganizationId(Long organizationId);

    void deleteByWorkflowId(Long workflowId);
}
