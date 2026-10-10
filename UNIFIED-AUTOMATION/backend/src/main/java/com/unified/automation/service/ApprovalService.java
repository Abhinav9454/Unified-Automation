package com.unified.automation.service;

import com.unified.automation.dto.response.ApprovalRequestResponse;
import com.unified.automation.dto.response.PendingCountsResponse;
import com.unified.automation.entity.ApprovalRequest;
import com.unified.automation.entity.ExecutionLog;
import com.unified.automation.entity.Task;
import com.unified.automation.entity.User;
import com.unified.automation.entity.Workflow;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.exception.UnauthorizedException;
import com.unified.automation.repository.ApprovalRequestRepository;
import com.unified.automation.repository.UserRepository;
import com.unified.automation.repository.WorkflowRepository;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import com.unified.automation.entity.ExecutionStatus;
import com.unified.automation.repository.ExecutionLogRepository;
import java.util.List;

@Service
@Transactional
public class ApprovalService {

    private final ApprovalRequestRepository approvalRequestRepository;
    private final UserRepository userRepository;
    private final WorkflowRepository workflowRepository;
    private final ExecutionLogRepository executionLogRepository;
    private final AuditLogService auditLogService;
    private final ObjectProvider<TaskExecutionService> taskExecutionServiceProvider;

    public ApprovalService(ApprovalRequestRepository approvalRequestRepository,
                           UserRepository userRepository,
                           WorkflowRepository workflowRepository,
                           ExecutionLogRepository executionLogRepository,
                           AuditLogService auditLogService,
                           ObjectProvider<TaskExecutionService> taskExecutionServiceProvider) {
        this.approvalRequestRepository = approvalRequestRepository;
        this.userRepository = userRepository;
        this.workflowRepository = workflowRepository;
        this.executionLogRepository = executionLogRepository;
        this.auditLogService = auditLogService;
        this.taskExecutionServiceProvider = taskExecutionServiceProvider;
    }

    public ApprovalRequest createApprovalRequest(Workflow workflow, Task task, ExecutionLog executionLog, String approverEmail) {
        ApprovalRequest request = new ApprovalRequest();
        request.setWorkflow(workflow);
        request.setTask(task);
        request.setExecutionLog(executionLog);
        request.setApproverEmail(approverEmail);
        request.setRequestType("TASK_APPROVAL");
        request.setStatus("PENDING");
        return approvalRequestRepository.save(request);
    }

    public ApprovalRequestResponse requestWorkflowExecution(Long workflowId, String inputPayload, String username) {
        User user = findUser(username);
        Workflow workflow = workflowRepository.findById(workflowId)
                .orElseThrow(() -> new ResourceNotFoundException("Workflow not found: " + workflowId));

        if (!isAdmin(user) && !workflow.getOrganization().getId().equals(user.getOrganization().getId())) {
            throw new UnauthorizedException("Cannot request execution for a workflow outside your workspace");
        }

        ApprovalRequest request = new ApprovalRequest();
        request.setWorkflow(workflow);
        request.setRequestedBy(user);
        request.setInputPayload(inputPayload);
        request.setRequestType("WORKFLOW_EXECUTION");
        request.setStatus("PENDING");
        ApprovalRequest saved = approvalRequestRepository.save(request);

        auditLogService.record(user, "EXECUTION_REQUESTED", "Workflow", String.valueOf(workflow.getId()),
                "User requested execution approval for workflow " + workflow.getName());

        return toResponse(saved);
    }

    public List<ApprovalRequestResponse> getApprovals(String username) {
        User user = findUser(username);
        List<ApprovalRequest> requests = isAdmin(user)
                ? approvalRequestRepository.findAllByOrderByCreatedAtDesc()
                : approvalRequestRepository.findByWorkflowOrganizationIdOrderByCreatedAtDesc(user.getOrganization().getId());

        return requests.stream().map(this::toResponse).toList();
    }

    public PendingCountsResponse getPendingCounts(String username) {
        User user = findUser(username);
        boolean admin = isAdmin(user);
        long pendingApprovals = admin
                ? approvalRequestRepository.countByStatus("PENDING")
                : approvalRequestRepository.countByWorkflowOrganizationIdAndStatus(user.getOrganization().getId(), "PENDING");
        long pendingUsers = admin ? userRepository.countByEnabledFalse() : 0L;
        return new PendingCountsResponse(pendingApprovals, pendingUsers, pendingApprovals + pendingUsers);
    }

    public ApprovalRequestResponse decide(Long id, boolean approved, String note, String username) {
        User user = findUser(username);
        boolean admin = isAdmin(user);
        ApprovalRequest request = approvalRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Approval request not found: " + id));

        if (!admin && !request.getWorkflow().getOrganization().getId().equals(user.getOrganization().getId())) {
            throw new ResourceNotFoundException("Approval request not found: " + id);
        }

        request.setStatus(approved ? "APPROVED" : "REJECTED");
        request.setDecisionNote(note);
        request.setDecidedAt(LocalDateTime.now());
        ApprovalRequest saved = approvalRequestRepository.save(request);

        auditLogService.record(user, approved ? "APPROVAL_ACCEPTED" : "APPROVAL_REJECTED",
                "ApprovalRequest", String.valueOf(saved.getId()),
                (approved ? "Approved" : "Rejected") + " request for workflow " + saved.getWorkflow().getName() + " by " + user.getUsername());

        // Update execution log for task approval if available
        if (saved.getExecutionLog() != null) {
            ExecutionLog log = saved.getExecutionLog();
            log.setStatus(approved ? ExecutionStatus.SUCCESS : ExecutionStatus.FAILED);
            log.setCompletedAt(LocalDateTime.now());
            if (!approved) {
                log.setErrorMessage("Rejected by approver " + user.getUsername() + (note != null ? ": " + note : ""));
            }
            executionLogRepository.save(log);
        }

        // If approved and was a workflow execution request, trigger execution
        if (approved && "WORKFLOW_EXECUTION".equalsIgnoreCase(saved.getRequestType()) && saved.getWorkflow() != null) {
            TaskExecutionService taskExecutionService = taskExecutionServiceProvider.getIfAvailable();
            if (taskExecutionService != null) {
                try {
                    taskExecutionService.executeWorkflow(saved.getWorkflow(), saved.getInputPayload());
                } catch (Exception ignored) {
                    // Execution failure is already tracked in execution_logs
                }
            }
        }

        // If approved and was a paused task approval, resume remaining tasks of the workflow
        if (approved && "TASK_APPROVAL".equalsIgnoreCase(saved.getRequestType()) && saved.getWorkflow() != null && saved.getTask() != null) {
            TaskExecutionService taskExecutionService = taskExecutionServiceProvider.getIfAvailable();
            if (taskExecutionService != null) {
                try {
                    String resumePayload = saved.getInputPayload();
                    if (resumePayload == null && saved.getExecutionLog() != null) {
                        resumePayload = saved.getExecutionLog().getOutputData();
                    }
                    taskExecutionService.resumeWorkflow(saved.getWorkflow(), saved.getTask(), resumePayload);
                } catch (Exception ignored) {
                }
            }
        }

        return toResponse(saved);
    }

    private boolean isAdmin(User user) {
        return user.getRoles().stream().anyMatch(role -> "ROLE_ADMIN".equals(role.getName()));
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private ApprovalRequestResponse toResponse(ApprovalRequest request) {
        return new ApprovalRequestResponse(
                request.getId(),
                request.getWorkflow() != null ? request.getWorkflow().getId() : null,
                request.getWorkflow() != null ? request.getWorkflow().getName() : "Workflow",
                request.getTask() != null ? request.getTask().getId() : null,
                request.getTask() != null ? request.getTask().getName() : null,
                request.getRequestedBy() != null ? request.getRequestedBy().getUsername() : null,
                request.getRequestedBy() != null ? request.getRequestedBy().getEmail() : null,
                request.getRequestType(),
                request.getInputPayload(),
                request.getApproverEmail(),
                request.getStatus(),
                request.getDecisionNote(),
                request.getCreatedAt(),
                request.getDecidedAt()
        );
    }
}
