package com.unified.automation.dto.response;

import java.time.LocalDateTime;

public record WorkflowVersionResponse(
        Long id,
        Long workflowId,
        Integer versionNumber,
        String name,
        String description,
        String definition,
        String createdByUsername,
        LocalDateTime createdAt
) {
}
