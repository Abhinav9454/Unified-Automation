package com.unified.automation.service;

import com.unified.automation.dto.request.SystemSettingsRequest;
import com.unified.automation.dto.request.SmtpTestRequest;
import com.unified.automation.dto.response.SystemSettingsResponse;
import com.unified.automation.entity.SystemSetting;
import com.unified.automation.repository.SystemSettingRepository;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZoneId;
import java.util.Properties;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional
public class SystemSettingsService {

    private static final String SCHEDULER_TIMEZONE = "schedulerTimezone";
    private static final String WORKFLOW_SCHEDULER_ENABLED = "workflowSchedulerEnabled";
    private static final String WEBHOOK_BASE_URL = "webhookBaseUrl";
    private static final String SMTP_HOST = "smtpHost";
    private static final String SMTP_PORT = "smtpPort";
    private static final String SMTP_USERNAME = "smtpUsername";
    private static final String SMTP_PASSWORD = "smtpPassword";
    private static final String SMTP_FROM_EMAIL = "smtpFromEmail";
    private static final String DEFAULT_EXECUTION_TIMEOUT_SECONDS = "defaultExecutionTimeoutSeconds";

    private final SystemSettingRepository systemSettingRepository;
    private final CredentialService credentialService;

    public SystemSettingsService(SystemSettingRepository systemSettingRepository,
                                 CredentialService credentialService) {
        this.systemSettingRepository = systemSettingRepository;
        this.credentialService = credentialService;
    }

    @Transactional(readOnly = true)
    public SystemSettingsResponse getSettings() {
        Map<String, String> settings = systemSettingRepository.findAll().stream()
                .collect(Collectors.toMap(SystemSetting::getKey, setting -> setting.getValue() == null ? "" : setting.getValue()));

        return new SystemSettingsResponse(
                settings.getOrDefault(SCHEDULER_TIMEZONE, "Asia/Calcutta"),
                Boolean.parseBoolean(settings.getOrDefault(WORKFLOW_SCHEDULER_ENABLED, "true")),
                settings.getOrDefault(WEBHOOK_BASE_URL, ""),
                settings.getOrDefault(SMTP_HOST, ""),
                parseInteger(settings.get(SMTP_PORT), 587),
                settings.getOrDefault(SMTP_USERNAME, ""),
                "",
                settings.getOrDefault(SMTP_FROM_EMAIL, ""),
                settings.getOrDefault(DEFAULT_EXECUTION_TIMEOUT_SECONDS, "300")
        );
    }

    public SystemSettingsResponse updateSettings(SystemSettingsRequest request) {
        upsert(SCHEDULER_TIMEZONE, request.schedulerTimezone());
        upsert(WORKFLOW_SCHEDULER_ENABLED, String.valueOf(request.workflowSchedulerEnabled()));
        upsert(WEBHOOK_BASE_URL, request.webhookBaseUrl());
        upsert(SMTP_HOST, request.smtpHost());
        upsert(SMTP_PORT, request.smtpPort() == null ? "587" : String.valueOf(request.smtpPort()));
        upsert(SMTP_USERNAME, request.smtpUsername());
        if (request.smtpPassword() != null && !request.smtpPassword().isBlank()) {
            upsert(SMTP_PASSWORD, credentialService.encryptSecret(request.smtpPassword()));
        }
        upsert(SMTP_FROM_EMAIL, request.smtpFromEmail());
        upsert(DEFAULT_EXECUTION_TIMEOUT_SECONDS, request.defaultExecutionTimeoutSeconds());
        return getSettings();
    }

    @Transactional(readOnly = true)
    public java.util.List<String> getAvailableTimezones() {
        return ZoneId.getAvailableZoneIds().stream()
                .sorted()
                .toList();
    }

    @Transactional(readOnly = true)
    public String getDecryptedSmtpPassword() {
        String encrypted = getSettingValue(SMTP_PASSWORD);
        if (encrypted == null || encrypted.isBlank()) {
            return null;
        }
        try {
            return credentialService.decryptSecret(encrypted);
        } catch (Exception e) {
            return encrypted;
        }
    }

    @Transactional(readOnly = true)
    public void testSmtpConnection(SmtpTestRequest request) {
        String username = normalize(request.smtpUsername());
        String password = normalize(request.smtpPassword());
        if (password == null) {
            String encrypted = getSettingValue(SMTP_PASSWORD);
            if (encrypted != null && !encrypted.isBlank()) {
                try {
                    password = credentialService.decryptSecret(encrypted);
                } catch (Exception e) {
                    password = encrypted;
                }
            }
        }

        String fromEmail = normalize(request.smtpFromEmail());
        if (fromEmail == null) {
            fromEmail = username;
        }

        if (fromEmail == null || fromEmail.isBlank()) {
            throw new IllegalArgumentException("SMTP from email is required");
        }

        JavaMailSenderImpl mailSender = new JavaMailSenderImpl();
        mailSender.setHost(request.smtpHost().trim());
        mailSender.setPort(request.smtpPort());
        if (username != null) {
            mailSender.setUsername(username);
        }
        if (password != null) {
            mailSender.setPassword(password);
        }

        Properties properties = mailSender.getJavaMailProperties();
        properties.put("mail.transport.protocol", "smtp");
        properties.put("mail.smtp.auth", String.valueOf(username != null && password != null));
        properties.put("mail.smtp.starttls.enable", "true");
        properties.put("mail.smtp.connectiontimeout", "5000");
        properties.put("mail.smtp.timeout", "5000");
        properties.put("mail.smtp.writetimeout", "5000");

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, false);
            helper.setTo(request.recipientEmail().trim());
            helper.setFrom(fromEmail);
            helper.setSubject("Unified Automation SMTP test");
            helper.setText("SMTP test successful. Unified Automation was able to connect and send this message.");
            mailSender.send(mimeMessage);
        } catch (Exception exception) {
            throw new IllegalStateException("SMTP test failed: " + exception.getMessage(), exception);
        }
    }

    private void upsert(String key, String value) {
        SystemSetting setting = systemSettingRepository.findByKey(key).orElseGet(() -> {
            SystemSetting created = new SystemSetting();
            created.setKey(key);
            return created;
        });
        setting.setValue(value == null ? "" : value.trim());
        systemSettingRepository.save(setting);
    }

    private String getSettingValue(String key) {
        return systemSettingRepository.findByKey(key)
                .map(SystemSetting::getValue)
                .map(this::normalize)
                .orElse(null);
    }

    private Integer parseInteger(String value, int fallback) {
        try {
            return value == null || value.isBlank() ? fallback : Integer.parseInt(value);
        } catch (NumberFormatException ignored) {
            return fallback;
        }
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
