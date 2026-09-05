package com.unified.automation.dto.response;

import java.time.LocalDateTime;

public record OrganizationResponse(
        Long id,
        String name,
        String slug,
        String domain,
        boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
