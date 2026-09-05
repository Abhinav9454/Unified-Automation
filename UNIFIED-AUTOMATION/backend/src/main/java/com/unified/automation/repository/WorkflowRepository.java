package com.unified.automation.repository;

import com.unified.automation.entity.Workflow;
import com.unified.automation.entity.WorkflowStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WorkflowRepository extends JpaRepository<Workflow, Long> {

    long countByStatus(WorkflowStatus status);

    List<Workflow> findAllByOrderByCreatedAtDesc();

    List<Workflow> findByStatus(WorkflowStatus status);

    List<Workflow> findByOrganizationIdOrderByCreatedAtDesc(Long organizationId);

    long countByOrganizationId(Long organizationId);

    long countByOrganizationIdAndStatus(Long organizationId, WorkflowStatus status);
}
