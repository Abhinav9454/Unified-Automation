package com.unified.automation.dto.response;

public record CustomToolResponse(
        Long id,
        String name,
        String type,
        String category,
        String description,
        String defaultConfig,
        boolean active
) {
}
