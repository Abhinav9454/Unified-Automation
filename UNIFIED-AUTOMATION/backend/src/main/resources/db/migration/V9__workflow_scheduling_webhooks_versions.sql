CREATE TABLE workflow_versions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    workflow_id BIGINT NOT NULL,
    version_number INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    definition JSON,
    created_by BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_workflow_versions_workflow FOREIGN KEY (workflow_id) REFERENCES workflows(id) ON DELETE CASCADE,
    CONSTRAINT fk_workflow_versions_created_by FOREIGN KEY (created_by) REFERENCES users(id),
    CONSTRAINT uq_workflow_versions_number UNIQUE (workflow_id, version_number)
);

CREATE TABLE workflow_webhooks (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    workflow_id BIGINT NOT NULL UNIQUE,
    token VARCHAR(80) NOT NULL UNIQUE,
    active BOOLEAN DEFAULT TRUE,
    last_triggered_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_workflow_webhooks_workflow FOREIGN KEY (workflow_id) REFERENCES workflows(id) ON DELETE CASCADE
);

CREATE INDEX idx_workflow_versions_workflow_created ON workflow_versions(workflow_id, created_at);
CREATE INDEX idx_workflow_webhooks_workflow ON workflow_webhooks(workflow_id);
