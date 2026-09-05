package com.unified.automation.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ChatRequest(
        @NotBlank
        @Size(max = 1000)
        String message,
        List<ChatHistoryMessage> history
) {
}
