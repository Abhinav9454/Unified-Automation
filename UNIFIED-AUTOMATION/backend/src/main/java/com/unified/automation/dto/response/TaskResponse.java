package com.unified.automation.dto.response;

import com.unified.automation.entity.TaskType;

public class TaskResponse {

    private Long id;
    private Long workflowId;
    private String workflowName;
    private String name;
    private TaskType type;
    private String config;
    private Integer orderIndex;
    private Integer retryCount;
    private Integer timeoutSeconds;

    public TaskResponse() {
    }

    public TaskResponse(Long id,
                        Long workflowId,
                        String workflowName,
                        String name,
                        TaskType type,
                        String config,
                        Integer orderIndex,
                        Integer retryCount,
                        Integer timeoutSeconds) {
        this.id = id;
        this.workflowId = workflowId;
        this.workflowName = workflowName;
        this.name = name;
        this.type = type;
        this.config = config;
        this.orderIndex = orderIndex;
        this.retryCount = retryCount;
        this.timeoutSeconds = timeoutSeconds;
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

    public String getName() {
        return name;
    }

    public TaskType getType() {
        return type;
    }

    public String getConfig() {
        return config;
    }

    public Integer getOrderIndex() {
        return orderIndex;
    }

    public Integer getRetryCount() {
        return retryCount;
    }

    public Integer getTimeoutSeconds() {
        return timeoutSeconds;
    }
}
