package com.unified.automation.dto.response;

public record SystemSettingsResponse(
        String schedulerTimezone,
        boolean workflowSchedulerEnabled,
        String webhookBaseUrl,
        String smtpHost,
        Integer smtpPort,
        String smtpUsername,
        String smtpPassword,
        String smtpFromEmail,
        String defaultExecutionTimeoutSeconds
) {
}
