CREATE TABLE workflows (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    organization_id BIGINT NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    definition JSON,
    status ENUM('DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED') DEFAULT 'DRAFT',
    created_by BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_workflows_organization FOREIGN KEY (organization_id) REFERENCES organizations(id),
    CONSTRAINT fk_workflows_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE tasks (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    workflow_id BIGINT NOT NULL,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(50) NOT NULL,
    config JSON,
    order_index INT DEFAULT 0,
    retry_count INT DEFAULT 0,
    timeout_seconds INT DEFAULT 300,
    CONSTRAINT fk_tasks_workflow FOREIGN KEY (workflow_id) REFERENCES workflows(id) ON DELETE CASCADE
);

CREATE TABLE execution_logs (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    workflow_id BIGINT NOT NULL,
    task_id BIGINT NULL,
    status ENUM('RUNNING', 'SUCCESS', 'FAILED', 'TIMEOUT') NOT NULL,
    input_data JSON,
    output_data JSON,
    error_message TEXT,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    execution_time_ms BIGINT,
    CONSTRAINT fk_execution_logs_workflow FOREIGN KEY (workflow_id) REFERENCES workflows(id),
    CONSTRAINT fk_execution_logs_task FOREIGN KEY (task_id) REFERENCES tasks(id)
);

CREATE INDEX idx_tasks_workflow_order ON tasks(workflow_id, order_index);
CREATE INDEX idx_execution_logs_workflow_started ON execution_logs(workflow_id, started_at);
CREATE INDEX idx_workflows_organization_status ON workflows(organization_id, status);
