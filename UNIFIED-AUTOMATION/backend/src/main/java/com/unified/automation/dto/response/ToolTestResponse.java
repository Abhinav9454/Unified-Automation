package com.unified.automation.dto.response;

public record ToolTestResponse(
        String toolType,
        String status,
        long durationMs,
        String output,
        String errorMessage,
        boolean success
) {
}
