ALTER TABLE execution_logs DROP FOREIGN KEY fk_execution_logs_workflow;

ALTER TABLE execution_logs
    ADD CONSTRAINT fk_execution_logs_workflow
    FOREIGN KEY (workflow_id) REFERENCES workflows(id) ON DELETE CASCADE;
