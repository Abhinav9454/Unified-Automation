package com.unified.automation.dto.response;

import java.time.LocalDateTime;

public record WorkflowWebhookResponse(
        Long workflowId,
        String token,
        String url,
        String signingSecret,
        String signatureHeader,
        String timestampHeader,
        boolean active,
        LocalDateTime lastTriggeredAt,
        LocalDateTime createdAt
) {
}
