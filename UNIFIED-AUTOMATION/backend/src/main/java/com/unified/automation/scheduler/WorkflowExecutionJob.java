package com.unified.automation.scheduler;

import com.unified.automation.entity.Workflow;
import com.unified.automation.repository.WorkflowRepository;
import com.unified.automation.service.TaskExecutionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.quartz.Job;
import org.quartz.JobExecutionContext;
import org.quartz.JobExecutionException;
import org.springframework.stereotype.Component;

@Component
public class WorkflowExecutionJob implements Job {

    @Autowired
    private WorkflowRepository workflowRepository;

    @Autowired
    private TaskExecutionService taskExecutionService;

    @Override
    public void execute(JobExecutionContext context) throws JobExecutionException {
        Long workflowId = context.getMergedJobDataMap().getLong("workflowId");
        Workflow workflow = workflowRepository.findById(workflowId)
                .orElseThrow(() -> new JobExecutionException("Workflow not found: " + workflowId));
        taskExecutionService.executeWorkflow(workflow, "{\"trigger\":\"cron\"}");
    }
}
