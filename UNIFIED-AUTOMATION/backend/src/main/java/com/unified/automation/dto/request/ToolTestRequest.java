package com.unified.automation.dto.request;

import jakarta.validation.constraints.NotBlank;

public record ToolTestRequest(
        @NotBlank(message = "Tool type is required")
        String type,

        String config,

        String inputPayload
) {
}
