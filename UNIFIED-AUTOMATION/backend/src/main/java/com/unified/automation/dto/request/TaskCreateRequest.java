package com.unified.automation.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TaskCreateRequest(
        @NotNull Long workflowId,
        @NotBlank String name,
        @NotBlank String type,
        String config,
        Integer orderIndex,
        Integer retryCount,
        Integer timeoutSeconds
) {
}
