package com.unified.automation.repository;

import com.unified.automation.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByWorkflowIdOrderByOrderIndexAsc(Long workflowId);

    long countByWorkflowOrganizationId(Long organizationId);

    void deleteByWorkflowId(Long workflowId);
}
