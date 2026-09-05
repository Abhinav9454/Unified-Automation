CREATE TABLE billing_payment_requests (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT NOT NULL,
    submitted_by_user_id BIGINT NOT NULL,
    reviewed_by_user_id BIGINT NULL,
    plan_code VARCHAR(40) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_number VARCHAR(20) NOT NULL,
    upi_id VARCHAR(80) NOT NULL,
    payment_reference VARCHAR(120) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    review_note VARCHAR(500) NULL,
    reviewed_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_billing_payment_requests_org FOREIGN KEY (organization_id) REFERENCES organizations(id),
    CONSTRAINT fk_billing_payment_requests_submitted_by FOREIGN KEY (submitted_by_user_id) REFERENCES users(id),
    CONSTRAINT fk_billing_payment_requests_reviewed_by FOREIGN KEY (reviewed_by_user_id) REFERENCES users(id)
);

CREATE INDEX idx_billing_payment_requests_org_created ON billing_payment_requests (organization_id, created_at DESC);
CREATE INDEX idx_billing_payment_requests_status_created ON billing_payment_requests (status, created_at DESC);
CREATE INDEX idx_billing_payment_requests_reference ON billing_payment_requests (payment_reference);
