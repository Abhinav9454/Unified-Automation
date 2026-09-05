package com.unified.automation.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChatHistoryMessage(
        @NotBlank
        String role,
        @NotBlank
        @Size(max = 4000)
        String content
) {
}
