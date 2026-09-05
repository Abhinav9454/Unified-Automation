CREATE TABLE IF NOT EXISTS workspace_invites (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    organization_id BIGINT NOT NULL,
    invited_by_user_id BIGINT NOT NULL,
    email VARCHAR(120) NOT NULL,
    role_name VARCHAR(50) NOT NULL,
    token VARCHAR(120) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    expires_at DATETIME NOT NULL,
    accepted_at DATETIME NULL,
    revoked_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND column_name = 'invited_by_user_id'
);
SET @ddl = IF(@column_exists = 0, 'ALTER TABLE workspace_invites ADD COLUMN invited_by_user_id BIGINT NULL AFTER organization_id', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND column_name = 'token'
);
SET @ddl = IF(@column_exists = 0, 'ALTER TABLE workspace_invites ADD COLUMN token VARCHAR(120) NULL AFTER role_name', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND column_name = 'status'
);
SET @ddl = IF(@column_exists = 0, 'ALTER TABLE workspace_invites ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT ''PENDING'' AFTER token', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND column_name = 'accepted_at'
);
SET @ddl = IF(@column_exists = 0, 'ALTER TABLE workspace_invites ADD COLUMN accepted_at DATETIME NULL AFTER expires_at', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND column_name = 'revoked_at'
);
SET @ddl = IF(@column_exists = 0, 'ALTER TABLE workspace_invites ADD COLUMN revoked_at DATETIME NULL AFTER accepted_at', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND column_name = 'updated_at'
);
SET @ddl = IF(@column_exists = 0, 'ALTER TABLE workspace_invites ADD COLUMN updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE workspace_invites
SET invited_by_user_id = COALESCE(invited_by_user_id, invited_by)
WHERE invited_by_user_id IS NULL
  AND invited_by IS NOT NULL;

UPDATE workspace_invites
SET token = COALESCE(token, CONCAT('legacy-invite-', id))
WHERE token IS NULL;

SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND column_name = 'accepted'
);
SET @ddl = IF(@column_exists = 1, 'UPDATE workspace_invites SET status = ''ACCEPTED'' WHERE accepted = 1 AND status = ''PENDING''', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE workspace_invites
SET expires_at = COALESCE(expires_at, DATE_ADD(NOW(), INTERVAL 7 DAY));

ALTER TABLE workspace_invites
    MODIFY COLUMN invited_by_user_id BIGINT NOT NULL,
    MODIFY COLUMN token VARCHAR(120) NOT NULL,
    MODIFY COLUMN status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    MODIFY COLUMN expires_at DATETIME NOT NULL,
    MODIFY COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    MODIFY COLUMN updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

SET @index_exists = (
    SELECT COUNT(*)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND index_name = 'uk_workspace_invites_token'
);
SET @ddl = IF(@index_exists = 0, 'CREATE UNIQUE INDEX uk_workspace_invites_token ON workspace_invites (token)', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @index_exists = (
    SELECT COUNT(*)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND index_name = 'idx_workspace_invites_org_created'
);
SET @ddl = IF(@index_exists = 0, 'CREATE INDEX idx_workspace_invites_org_created ON workspace_invites (organization_id, created_at DESC)', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @index_exists = (
    SELECT COUNT(*)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND index_name = 'idx_workspace_invites_status'
);
SET @ddl = IF(@index_exists = 0, 'CREATE INDEX idx_workspace_invites_status ON workspace_invites (status)', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.referential_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND constraint_name = 'fk_workspace_invites_org'
);
SET @ddl = IF(@constraint_exists = 0, 'ALTER TABLE workspace_invites ADD CONSTRAINT fk_workspace_invites_org FOREIGN KEY (organization_id) REFERENCES organizations(id)', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.referential_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'workspace_invites'
      AND constraint_name = 'fk_workspace_invites_user'
);
SET @ddl = IF(@constraint_exists = 0, 'ALTER TABLE workspace_invites ADD CONSTRAINT fk_workspace_invites_user FOREIGN KEY (invited_by_user_id) REFERENCES users(id)', 'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
