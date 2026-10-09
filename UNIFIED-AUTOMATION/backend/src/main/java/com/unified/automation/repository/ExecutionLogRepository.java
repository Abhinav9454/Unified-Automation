package com.unified.automation.repository;

import com.unified.automation.entity.ExecutionLog;
import com.unified.automation.entity.ExecutionStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ExecutionLogRepository extends MongoRepository<ExecutionLog, Long> {

    long countByStatus(ExecutionStatus status);

    List<ExecutionLog> findTop10ByOrderByStartedAtDesc();

    List<ExecutionLog> findByWorkflowIdOrderByStartedAtDesc(Long workflowId);

    java.util.Optional<ExecutionLog> findTopByWorkflowIdAndStatusOrderByStartedAtDesc(Long workflowId, ExecutionStatus status);

    long countByWorkflowOrganizationIdAndStatus(Long organizationId, ExecutionStatus status);

    long countByWorkflowOrganizationIdAndTaskIsNullAndStartedAtBetween(Long organizationId,
                                                                       LocalDateTime startedAt,
                                                                       LocalDateTime endedAt);

    List<ExecutionLog> findTop10ByWorkflowOrganizationIdOrderByStartedAtDesc(Long organizationId);

    List<ExecutionLog> findTop20ByWorkflowOrganizationIdAndTaskIsNullAndStartedAtBetweenOrderByStartedAtDesc(Long organizationId,
                                                                                                               LocalDateTime startedAt,
                                                                                                               LocalDateTime endedAt);

    List<ExecutionLog> findByWorkflowIdAndWorkflowOrganizationIdOrderByStartedAtDesc(Long workflowId, Long organizationId);

    List<ExecutionLog> findTop50ByStatusOrderByStartedAtDesc(ExecutionStatus status);

    List<ExecutionLog> findTop50ByWorkflowOrganizationIdAndStatusOrderByStartedAtDesc(Long organizationId, ExecutionStatus status);

    long countByStartedAtBefore(LocalDateTime cutoff);

    long deleteByStartedAtBefore(LocalDateTime cutoff);
}
