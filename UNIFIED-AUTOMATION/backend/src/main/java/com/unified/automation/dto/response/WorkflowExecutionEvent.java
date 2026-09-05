package com.unified.automation.dto.response;

import com.unified.automation.entity.ExecutionStatus;

import java.time.LocalDateTime;

public record WorkflowExecutionEvent(
        Long workflowId,
        Long taskId,
        String taskName,
        ExecutionStatus status,
        String message,
        LocalDateTime timestamp
) {
}
