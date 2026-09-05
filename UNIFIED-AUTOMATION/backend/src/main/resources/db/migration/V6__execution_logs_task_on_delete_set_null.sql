ALTER TABLE execution_logs DROP FOREIGN KEY fk_execution_logs_task;

ALTER TABLE execution_logs
    ADD CONSTRAINT fk_execution_logs_task
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL;
