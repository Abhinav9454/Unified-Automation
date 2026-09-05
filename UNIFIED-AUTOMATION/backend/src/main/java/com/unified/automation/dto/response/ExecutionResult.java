package com.unified.automation.dto.response;

import com.unified.automation.entity.ExecutionStatus;

public class ExecutionResult {

    private Long workflowId;
    private Long workflowExecutionLogId;
    private ExecutionStatus status;
    private String message;
    private Long executionTimeMs;

    public ExecutionResult() {
    }

    public ExecutionResult(Long workflowId,
                           Long workflowExecutionLogId,
                           ExecutionStatus status,
                           String message,
                           Long executionTimeMs) {
        this.workflowId = workflowId;
        this.workflowExecutionLogId = workflowExecutionLogId;
        this.status = status;
        this.message = message;
        this.executionTimeMs = executionTimeMs;
    }

    public Long getWorkflowId() {
        return workflowId;
    }

    public void setWorkflowId(Long workflowId) {
        this.workflowId = workflowId;
    }

    public Long getWorkflowExecutionLogId() {
        return workflowExecutionLogId;
    }

    public void setWorkflowExecutionLogId(Long workflowExecutionLogId) {
        this.workflowExecutionLogId = workflowExecutionLogId;
    }

    public ExecutionStatus getStatus() {
        return status;
    }

    public void setStatus(ExecutionStatus status) {
        this.status = status;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public Long getExecutionTimeMs() {
        return executionTimeMs;
    }

    public void setExecutionTimeMs(Long executionTimeMs) {
        this.executionTimeMs = executionTimeMs;
    }
}
