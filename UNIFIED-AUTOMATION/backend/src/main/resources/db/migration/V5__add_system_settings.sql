CREATE TABLE system_settings (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    setting_key VARCHAR(120) NOT NULL UNIQUE,
    setting_value TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO system_settings (setting_key, setting_value) VALUES
('schedulerTimezone', 'Asia/Calcutta'),
('workflowSchedulerEnabled', 'true'),
('webhookBaseUrl', ''),
('smtpHost', ''),
('defaultExecutionTimeoutSeconds', '300');
