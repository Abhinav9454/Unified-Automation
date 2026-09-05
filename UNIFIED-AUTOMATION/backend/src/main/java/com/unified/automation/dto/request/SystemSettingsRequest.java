package com.unified.automation.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record SystemSettingsRequest(
        @NotBlank String schedulerTimezone,
        @NotNull Boolean workflowSchedulerEnabled,
        String webhookBaseUrl,
        String smtpHost,
        Integer smtpPort,
        String smtpUsername,
        String smtpPassword,
        String smtpFromEmail,
        @NotBlank String defaultExecutionTimeoutSeconds
) {
}
