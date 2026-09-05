package com.unified.automation.dto.request;

import com.unified.automation.entity.WorkflowStatus;
import jakarta.validation.constraints.NotBlank;

public class WorkflowCreateRequest {

    @NotBlank
    private String name;

    private String description;
    private String definition;
    private WorkflowStatus status;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getDefinition() {
        return definition;
    }

    public void setDefinition(String definition) {
        this.definition = definition;
    }

    public WorkflowStatus getStatus() {
        return status;
    }

    public void setStatus(WorkflowStatus status) {
        this.status = status;
    }
}
