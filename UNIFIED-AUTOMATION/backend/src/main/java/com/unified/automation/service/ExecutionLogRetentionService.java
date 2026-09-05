package com.unified.automation.service;

import com.unified.automation.repository.ExecutionLogRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@Transactional
public class ExecutionLogRetentionService {

    private static final Logger log = LoggerFactory.getLogger(ExecutionLogRetentionService.class);

    private final ExecutionLogRepository executionLogRepository;

    public ExecutionLogRetentionService(ExecutionLogRepository executionLogRepository) {
        this.executionLogRepository = executionLogRepository;
    }

    @Scheduled(cron = "${app.execution-log-prune.cron:0 0 3 * * *}")
    public void pruneOldLogsScheduled() {
        long deleted = pruneOldLogs(30);
        if (deleted > 0) {
            log.info("Pruned {} execution logs older than 30 days", deleted);
        }
    }

    public long pruneOldLogs(int retentionDays) {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(Math.max(retentionDays, 1));
        return executionLogRepository.deleteByStartedAtBefore(cutoff);
    }
}
