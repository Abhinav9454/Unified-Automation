package com.unified.automation.service;

import com.unified.automation.dto.response.ApprovalRequestResponse;
import com.unified.automation.entity.ApprovalRequest;
import com.unified.automation.entity.ExecutionLog;
import com.unified.automation.entity.Task;
import com.unified.automation.entity.User;
import com.unified.automation.entity.Workflow;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.repository.ApprovalRequestRepository;
import com.unified.automation.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class ApprovalService {

    private final ApprovalRequestRepository approvalRequestRepository;
    private final UserRepository userRepository;

    public ApprovalService(ApprovalRequestRepository approvalRequestRepository,
                           UserRepository userRepository) {
        this.approvalRequestRepository = approvalRequestRepository;
        this.userRepository = userRepository;
    }

    public ApprovalRequest createApprovalRequest(Workflow workflow, Task task, ExecutionLog executionLog, String approverEmail) {
        ApprovalRequest request = new ApprovalRequest();
        request.setWorkflow(workflow);
        request.setTask(task);
        request.setExecutionLog(executionLog);
        request.setApproverEmail(approverEmail);
        request.setStatus("PENDING");
        return approvalRequestRepository.save(request);
    }

    public List<ApprovalRequestResponse> getApprovals(String username) {
        User user = findUser(username);
        return approvalRequestRepository.findByWorkflowOrganizationIdOrderByCreatedAtDesc(user.getOrganization().getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public ApprovalRequestResponse decide(Long id, boolean approved, String note, String username) {
        User user = findUser(username);
        ApprovalRequest request = approvalRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Approval request not found: " + id));
        if (!request.getWorkflow().getOrganization().getId().equals(user.getOrganization().getId())) {
            throw new ResourceNotFoundException("Approval request not found: " + id);
        }
        request.setStatus(approved ? "APPROVED" : "REJECTED");
        request.setDecisionNote(note);
        request.setDecidedAt(LocalDateTime.now());
        return toResponse(approvalRequestRepository.save(request));
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private ApprovalRequestResponse toResponse(ApprovalRequest request) {
        return new ApprovalRequestResponse(
                request.getId(),
                request.getWorkflow().getId(),
                request.getWorkflow().getName(),
                request.getTask().getId(),
                request.getTask().getName(),
                request.getApproverEmail(),
                request.getStatus(),
                request.getDecisionNote(),
                request.getCreatedAt(),
                request.getDecidedAt()
        );
    }
}
