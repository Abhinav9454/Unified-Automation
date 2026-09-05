package com.unified.automation.dto.request;

import jakarta.validation.constraints.NotBlank;

public record CustomToolRequest(
        @NotBlank String name,
        @NotBlank String type,
        @NotBlank String category,
        String description,
        String defaultConfig
) {
}
