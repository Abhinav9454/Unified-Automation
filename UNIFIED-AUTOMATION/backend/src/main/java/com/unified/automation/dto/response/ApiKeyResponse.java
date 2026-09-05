package com.unified.automation.dto.response;

import java.time.LocalDateTime;

public record ApiKeyResponse(
        Long id,
        Long organizationId,
        String organizationName,
        String name,
        String keyPrefix,
        boolean active,
        LocalDateTime lastUsedAt,
        LocalDateTime expiresAt,
        LocalDateTime createdAt
) {
}
