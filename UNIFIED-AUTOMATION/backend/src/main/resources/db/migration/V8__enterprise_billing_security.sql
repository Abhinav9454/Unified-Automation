ALTER TABLE organizations
    ADD COLUMN plan VARCHAR(40) DEFAULT 'FREE',
    ADD COLUMN monthly_execution_limit INT DEFAULT 1000,
    ADD COLUMN monthly_execution_count INT DEFAULT 0,
    ADD COLUMN stripe_customer_id VARCHAR(120);

CREATE TABLE credentials (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    organization_id BIGINT NOT NULL,
    created_by BIGINT,
    name VARCHAR(120) NOT NULL,
    provider VARCHAR(80) NOT NULL,
    secret_ciphertext TEXT NOT NULL,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_credentials_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_credentials_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE audit_logs (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    organization_id BIGINT NOT NULL,
    actor_id BIGINT,
    action VARCHAR(80) NOT NULL,
    target_type VARCHAR(80) NOT NULL,
    target_id VARCHAR(80),
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_logs_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_id) REFERENCES users(id)
);

CREATE TABLE workspace_invites (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    organization_id BIGINT NOT NULL,
    invited_by BIGINT,
    email VARCHAR(120) NOT NULL,
    role_name VARCHAR(50) NOT NULL,
    token_hash VARCHAR(128) NOT NULL,
    accepted BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_workspace_invites_organization FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_workspace_invites_invited_by FOREIGN KEY (invited_by) REFERENCES users(id)
);

CREATE INDEX idx_credentials_org ON credentials(organization_id, created_at);
CREATE INDEX idx_audit_logs_org_created ON audit_logs(organization_id, created_at);
CREATE INDEX idx_workspace_invites_org ON workspace_invites(organization_id, created_at);
