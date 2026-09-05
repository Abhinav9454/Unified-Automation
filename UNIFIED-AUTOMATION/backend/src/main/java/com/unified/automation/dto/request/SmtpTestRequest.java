package com.unified.automation.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record SmtpTestRequest(
        @NotBlank String smtpHost,
        @NotNull Integer smtpPort,
        String smtpUsername,
        String smtpPassword,
        @Email String smtpFromEmail,
        @Email @NotBlank String recipientEmail
) {
}
