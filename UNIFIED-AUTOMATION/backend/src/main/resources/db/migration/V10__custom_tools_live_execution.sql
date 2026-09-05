CREATE TABLE custom_tools (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    organization_id BIGINT NULL,
    name VARCHAR(120) NOT NULL,
    type VARCHAR(80) NOT NULL UNIQUE,
    category VARCHAR(80) NOT NULL,
    description TEXT,
    default_config JSON,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_custom_tools_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

CREATE TABLE approval_requests (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    workflow_id BIGINT NOT NULL,
    task_id BIGINT NOT NULL,
    execution_log_id BIGINT NOT NULL,
    requested_by BIGINT NULL,
    approver_email VARCHAR(120),
    status VARCHAR(40) DEFAULT 'PENDING',
    decision_note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    decided_at TIMESTAMP NULL,
    CONSTRAINT fk_approval_requests_workflow FOREIGN KEY (workflow_id) REFERENCES workflows(id) ON DELETE CASCADE,
    CONSTRAINT fk_approval_requests_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    CONSTRAINT fk_approval_requests_log FOREIGN KEY (execution_log_id) REFERENCES execution_logs(id) ON DELETE CASCADE,
    CONSTRAINT fk_approval_requests_requested_by FOREIGN KEY (requested_by) REFERENCES users(id)
);

CREATE INDEX idx_custom_tools_active_category ON custom_tools(active, category);
CREATE INDEX idx_approval_requests_status ON approval_requests(status, created_at);
