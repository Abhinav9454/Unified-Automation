package com.unified.automation.controller;

import com.unified.automation.dto.request.TaskCreateRequest;
import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.ExecutionLogResponse;
import com.unified.automation.dto.response.TaskResponse;
import com.unified.automation.service.TaskExecutionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/tasks")
public class TaskController {

    private final TaskExecutionService taskExecutionService;

    public TaskController(TaskExecutionService taskExecutionService) {
        this.taskExecutionService = taskExecutionService;
    }

    @GetMapping("/workflow/{workflowId}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<List<TaskResponse>>> getTasksByWorkflow(@PathVariable Long workflowId,
                                                                              Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Tasks fetched successfully",
                taskExecutionService.getTasksForWorkflow(workflowId, authentication.getName())
        ));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<TaskResponse>> getTask(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("Task fetched successfully", taskExecutionService.getTaskById(id, authentication.getName())));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<TaskResponse>> createTask(@Valid @RequestBody TaskCreateRequest request,
                                                                Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Task created successfully", taskExecutionService.createTask(request, authentication.getName())));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<TaskResponse>> updateTask(@PathVariable Long id,
                                                                @Valid @RequestBody TaskCreateRequest request,
                                                                Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("Task updated successfully", taskExecutionService.updateTask(id, request, authentication.getName())));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteTask(@PathVariable Long id, Authentication authentication) {
        taskExecutionService.deleteTask(id, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Task deleted successfully", null));
    }

    @GetMapping("/logs/{workflowId}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<List<ExecutionLogResponse>>> getLogs(@PathVariable Long workflowId,
                                                                           Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Execution logs fetched successfully",
                taskExecutionService.getExecutionLogs(workflowId, authentication.getName())
        ));
    }
}
