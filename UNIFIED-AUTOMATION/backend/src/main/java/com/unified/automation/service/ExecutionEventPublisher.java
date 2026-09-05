package com.unified.automation.service;

import com.unified.automation.dto.response.WorkflowExecutionEvent;
import com.unified.automation.entity.ExecutionStatus;
import com.unified.automation.entity.Task;
import com.unified.automation.entity.Workflow;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class ExecutionEventPublisher {

    private final SimpMessagingTemplate messagingTemplate;

    public ExecutionEventPublisher(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void publish(Workflow workflow, Task task, ExecutionStatus status, String message) {
        messagingTemplate.convertAndSend(
                "/topic/workflows/" + workflow.getId() + "/executions",
                new WorkflowExecutionEvent(
                        workflow.getId(),
                        task != null ? task.getId() : null,
                        task != null ? task.getName() : null,
                        status,
                        message,
                        LocalDateTime.now()
                )
        );
    }
}
