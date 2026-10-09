package com.unified.automation.service;

import com.unified.automation.entity.ExecutionLog;
import com.unified.automation.entity.ExecutionStatus;
import com.unified.automation.entity.User;
import com.unified.automation.entity.WorkflowStatus;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.repository.ExecutionLogRepository;
import com.unified.automation.repository.TaskRepository;
import com.unified.automation.repository.UserRepository;
import com.unified.automation.repository.WorkflowRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private final WorkflowRepository workflowRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final ExecutionLogRepository executionLogRepository;

    public ReportService(WorkflowRepository workflowRepository,
                         TaskRepository taskRepository,
                         UserRepository userRepository,
                         ExecutionLogRepository executionLogRepository) {
        this.workflowRepository = workflowRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.executionLogRepository = executionLogRepository;
    }

    public Map<String, Object> getSummary(String username) {
        User user = findUser(username);
        Map<String, Object> summary = new LinkedHashMap<>();
        if (hasRole(user, "ROLE_ADMIN")) {
            summary.put("workflowCount", workflowRepository.count());
            summary.put("activeWorkflowCount", workflowRepository.countByStatus(WorkflowStatus.ACTIVE));
            summary.put("taskCount", taskRepository.count());
            summary.put("userCount", userRepository.count());
            summary.put("successExecutions", executionLogRepository.countByStatus(ExecutionStatus.SUCCESS));
            summary.put("failedExecutions", executionLogRepository.countByStatus(ExecutionStatus.FAILED));
            summary.put("recentExecutions", toExecutionItems(executionLogRepository.findTop10ByOrderByStartedAtDesc()));
            return summary;
        }

        Long organizationId = user.getOrganization().getId();
        summary.put("workflowCount", workflowRepository.countByOrganizationId(organizationId));
        summary.put("activeWorkflowCount", workflowRepository.countByOrganizationIdAndStatus(organizationId, WorkflowStatus.ACTIVE));
        summary.put("taskCount", taskRepository.countByWorkflowOrganizationId(organizationId));
        summary.put("userCount", userRepository.findByOrganizationIdOrderByCreatedAtDesc(organizationId).size());
        summary.put("successExecutions", executionLogRepository.countByWorkflowOrganizationIdAndStatus(organizationId, ExecutionStatus.SUCCESS));
        summary.put("failedExecutions", executionLogRepository.countByWorkflowOrganizationIdAndStatus(organizationId, ExecutionStatus.FAILED));
        summary.put("recentExecutions", toExecutionItems(executionLogRepository.findTop10ByWorkflowOrganizationIdOrderByStartedAtDesc(organizationId)));
        return summary;
    }

    public List<Map<String, Object>> getWorkflowExecutionHistory(Long workflowId, String username) {
        User user = findUser(username);
        if (!hasRole(user, "ROLE_ADMIN")) {
            return toExecutionItems(executionLogRepository.findByWorkflowIdAndWorkflowOrganizationIdOrderByStartedAtDesc(
                    workflowId,
                    user.getOrganization().getId()
            ));
        }
        return toExecutionItems(executionLogRepository.findByWorkflowIdOrderByStartedAtDesc(workflowId));
    }

    public List<Map<String, Object>> getDlqLogs(String username) {
        User user = findUser(username);
        List<ExecutionLog> logs;
        if (hasRole(user, "ROLE_ADMIN")) {
            logs = executionLogRepository.findTop50ByStatusOrderByStartedAtDesc(ExecutionStatus.FAILED);
        } else {
            logs = executionLogRepository.findTop50ByWorkflowOrganizationIdAndStatusOrderByStartedAtDesc(
                    user.getOrganization().getId(),
                    ExecutionStatus.FAILED
            );
        }
        return toExecutionItems(logs);
    }

    private List<Map<String, Object>> toExecutionItems(List<ExecutionLog> logs) {
        return logs.stream().map(log -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", log.getId());
            item.put("workflowId", log.getWorkflow().getId());
            item.put("workflowName", log.getWorkflow().getName());
            item.put("taskId", log.getTask() != null ? log.getTask().getId() : null);
            item.put("taskName", log.getTask() != null ? log.getTask().getName() : null);
            item.put("status", log.getStatus());
            item.put("inputData", log.getInputData());
            item.put("outputData", log.getOutputData());
            item.put("errorMessage", log.getErrorMessage());
            item.put("startedAt", log.getStartedAt());
            item.put("completedAt", log.getCompletedAt());
            item.put("executionTimeMs", log.getExecutionTimeMs());
            return item;
        }).toList();
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private boolean hasRole(User user, String roleName) {
        return user.getRoles().stream().anyMatch(role -> role.getName().equals(roleName));
    }
}
