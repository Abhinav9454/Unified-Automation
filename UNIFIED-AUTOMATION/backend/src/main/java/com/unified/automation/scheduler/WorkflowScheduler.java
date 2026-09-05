package com.unified.automation.scheduler;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.unified.automation.entity.Workflow;
import com.unified.automation.entity.WorkflowStatus;
import com.unified.automation.repository.WorkflowRepository;
import org.quartz.CronScheduleBuilder;
import org.quartz.JobBuilder;
import org.quartz.JobDataMap;
import org.quartz.JobKey;
import org.quartz.Scheduler;
import org.quartz.TriggerBuilder;
import org.quartz.TriggerKey;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

@Service
public class WorkflowScheduler {

    private final Scheduler scheduler;
    private final WorkflowRepository workflowRepository;
    private final ObjectMapper objectMapper;

    public WorkflowScheduler(Scheduler scheduler,
                             WorkflowRepository workflowRepository,
                             ObjectMapper objectMapper) {
        this.scheduler = scheduler;
        this.workflowRepository = workflowRepository;
        this.objectMapper = objectMapper;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void registerActiveWorkflows() {
        workflowRepository.findByStatus(WorkflowStatus.ACTIVE).forEach(this::syncWorkflow);
    }

    public void syncWorkflow(Workflow workflow) {
        try {
            JobKey jobKey = jobKey(workflow.getId());
            TriggerKey triggerKey = triggerKey(workflow.getId());
            if (scheduler.checkExists(jobKey)) {
                scheduler.deleteJob(jobKey);
            }

            String cronExpression = findCronExpression(workflow);
            if (workflow.getStatus() != WorkflowStatus.ACTIVE || cronExpression == null || cronExpression.isBlank()) {
                return;
            }

            JobDataMap data = new JobDataMap();
            data.put("workflowId", workflow.getId());

            var job = JobBuilder.newJob(WorkflowExecutionJob.class)
                    .withIdentity(jobKey)
                    .usingJobData(data)
                    .build();
            var trigger = TriggerBuilder.newTrigger()
                    .withIdentity(triggerKey)
                    .withSchedule(CronScheduleBuilder.cronSchedule(cronExpression))
                    .forJob(job)
                    .build();

            scheduler.scheduleJob(job, trigger);
        } catch (Exception exception) {
            throw new IllegalStateException("Workflow schedule could not be synced: " + workflow.getId(), exception);
        }
    }

    private String findCronExpression(Workflow workflow) throws Exception {
        if (workflow.getDefinition() == null || workflow.getDefinition().isBlank()) {
            return null;
        }
        JsonNode nodes = objectMapper.readTree(workflow.getDefinition()).path("nodes");
        if (!nodes.isArray()) {
            return null;
        }
        for (JsonNode node : nodes) {
            JsonNode data = node.path("data");
            if ("CRON_TRIGGER".equalsIgnoreCase(data.path("type").asText())) {
                JsonNode config = parseConfig(data.path("config").asText("{}"));
                if (config.hasNonNull("cronExpression")) {
                    return config.path("cronExpression").asText();
                }
                return config.path("cron").asText(null);
            }
        }
        return null;
    }

    private JsonNode parseConfig(String rawConfig) throws Exception {
        if (rawConfig == null || rawConfig.isBlank()) {
            return objectMapper.createObjectNode();
        }
        return objectMapper.readTree(rawConfig);
    }

    private JobKey jobKey(Long workflowId) {
        return JobKey.jobKey("workflow-" + workflowId, "workflow-schedules");
    }

    private TriggerKey triggerKey(Long workflowId) {
        return TriggerKey.triggerKey("workflow-" + workflowId, "workflow-schedules");
    }
}
