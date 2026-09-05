package com.unified.automation.dto.request;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDateTime;

public record ApiKeyCreateRequest(
        @NotBlank String name,
        LocalDateTime expiresAt
) {
}
