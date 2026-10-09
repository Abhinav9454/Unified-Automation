package com.unified.automation.dto.request;

import jakarta.validation.constraints.NotBlank;

public record WorkflowAiGenerateRequest(
        @NotBlank(message = "Prompt cannot be empty")
        String prompt
) {
}
