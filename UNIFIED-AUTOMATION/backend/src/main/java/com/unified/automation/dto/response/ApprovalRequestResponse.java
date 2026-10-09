package com.unified.automation.dto.response;

import java.time.LocalDateTime;

public record ApprovalRequestResponse(
        Long id,
        Long workflowId,
        String workflowName,
        Long taskId,
        String taskName,
        String requestedByUsername,
        String requestedByEmail,
        String requestType,
        String inputPayload,
        String approverEmail,
        String status,
        String decisionNote,
        LocalDateTime createdAt,
        LocalDateTime decidedAt
) {
}
