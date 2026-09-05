package com.unified.automation.dto.response;

import java.time.LocalDateTime;

public record CredentialResponse(
        Long id,
        String name,
        String provider,
        String secretMask,
        boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
