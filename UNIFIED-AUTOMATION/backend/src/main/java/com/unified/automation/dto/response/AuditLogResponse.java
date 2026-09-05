package com.unified.automation.dto.response;

import java.time.LocalDateTime;

public record AuditLogResponse(
        Long id,
        String actorUsername,
        String action,
        String targetType,
        String targetId,
        String metadata,
        LocalDateTime createdAt
) {
}
