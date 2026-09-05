package com.unified.automation.dto.response;

import com.unified.automation.entity.ExecutionStatus;

import java.time.LocalDateTime;

public class ExecutionLogResponse {

    private Long id;
    private Long workflowId;
    private String workflowName;
    private Long taskId;
    private String taskName;
    private ExecutionStatus status;
    private String inputData;
    private String outputData;
    private String errorMessage;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private Long executionTimeMs;

    public ExecutionLogResponse() {
    }

    public ExecutionLogResponse(Long id,
                                Long workflowId,
                                String workflowName,
                                Long taskId,
                                String taskName,
                                ExecutionStatus status,
                                String inputData,
                                String outputData,
                                String errorMessage,
                                LocalDateTime startedAt,
                                LocalDateTime completedAt,
                                Long executionTimeMs) {
        this.id = id;
        this.workflowId = workflowId;
        this.workflowName = workflowName;
        this.taskId = taskId;
        this.taskName = taskName;
        this.status = status;
        this.inputData = inputData;
        this.outputData = outputData;
        this.errorMessage = errorMessage;
        this.startedAt = startedAt;
        this.completedAt = completedAt;
        this.executionTimeMs = executionTimeMs;
    }

    public Long getId() {
        return id;
    }

    public Long getWorkflowId() {
        return workflowId;
    }

    public String getWorkflowName() {
        return workflowName;
    }

    public Long getTaskId() {
        return taskId;
    }

    public String getTaskName() {
        return taskName;
    }

    public ExecutionStatus getStatus() {
        return status;
    }

    public String getInputData() {
        return inputData;
    }

    public String getOutputData() {
        return outputData;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public LocalDateTime getStartedAt() {
        return startedAt;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public Long getExecutionTimeMs() {
        return executionTimeMs;
    }
}
