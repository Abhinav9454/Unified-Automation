ALTER TABLE workflow_webhooks
    ADD COLUMN signing_secret VARCHAR(120) NULL AFTER token;

UPDATE workflow_webhooks
SET signing_secret = CONCAT('whsec_', REPLACE(UUID(), '-', ''), REPLACE(UUID(), '-', ''))
WHERE signing_secret IS NULL;

ALTER TABLE workflow_webhooks
    MODIFY COLUMN signing_secret VARCHAR(120) NOT NULL;
