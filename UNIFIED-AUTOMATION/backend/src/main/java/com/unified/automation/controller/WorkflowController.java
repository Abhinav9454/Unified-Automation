package com.unified.automation.controller;

import com.unified.automation.dto.request.WorkflowCreateRequest;
import com.unified.automation.dto.request.WebhookTransformPreviewRequest;
import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.ExecutionResult;
import com.unified.automation.dto.response.WebhookTransformPreviewResponse;
import com.unified.automation.dto.response.WorkflowVersionResponse;
import com.unified.automation.dto.response.WorkflowWebhookResponse;
import com.unified.automation.dto.response.WorkflowResponse;
import com.unified.automation.dto.response.WorkflowExportBlueprint;
import com.unified.automation.dto.response.WorkflowBatchExportBundle;
import com.unified.automation.entity.WorkflowStatus;
import com.unified.automation.service.WorkflowService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import com.unified.automation.dto.request.WorkflowAiGenerateRequest;
import com.unified.automation.dto.response.WorkflowAiGenerateResponse;
import com.unified.automation.service.WorkflowAiGeneratorService;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/workflows")
@Tag(name = "Workflow Management")
public class WorkflowController {

    private final WorkflowService workflowService;
    private final WorkflowAiGeneratorService workflowAiGeneratorService;
    private final ObjectMapper objectMapper;

    public WorkflowController(WorkflowService workflowService,
                              WorkflowAiGeneratorService workflowAiGeneratorService,
                              ObjectMapper objectMapper) {
        this.workflowService = workflowService;
        this.workflowAiGeneratorService = workflowAiGeneratorService;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/ai-generate")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowAiGenerateResponse>> generateWorkflowFromAi(
            @Valid @RequestBody WorkflowAiGenerateRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow generated successfully by AI Copilot",
                workflowAiGeneratorService.generateWorkflow(request, authentication.getName())
        ));
    }


    @GetMapping
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<WorkflowResponse>>> getAllWorkflows(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflows fetched successfully",
                workflowService.getAllWorkflows(authentication.getName())
        ));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowResponse>> getWorkflow(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow fetched successfully",
                workflowService.getWorkflowById(id, authentication.getName())
        ));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowResponse>> createWorkflow(@Valid @RequestBody WorkflowCreateRequest request,
                                                                        Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Workflow created successfully",
                        workflowService.createWorkflow(request, authentication.getName())
                ));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowResponse>> updateWorkflow(@PathVariable Long id,
                                                                        @Valid @RequestBody WorkflowCreateRequest request,
                                                                        Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow updated successfully",
                workflowService.updateWorkflow(id, request, authentication.getName())
        ));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteWorkflow(@PathVariable Long id, Authentication authentication) {
        workflowService.deleteWorkflow(id, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Workflow deleted successfully", null));
    }

    @PostMapping("/{id}/duplicate")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowResponse>> duplicateWorkflow(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Workflow duplicated successfully",
                        workflowService.duplicateWorkflow(id, authentication.getName())
                ));
    }

    @PostMapping("/{id}/status/{status}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowResponse>> updateWorkflowStatus(@PathVariable Long id,
                                                                              @PathVariable WorkflowStatus status,
                                                                              Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow status updated successfully",
                workflowService.updateWorkflowStatus(id, status, authentication.getName())
        ));
    }

    @PostMapping("/{id}/execute")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<ExecutionResult>> executeWorkflow(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> body,
            Authentication authentication) {
        String inputPayload = null;
        if (body != null && !body.isEmpty()) {
            if (body.containsKey("inputPayload") && body.get("inputPayload") instanceof String str) {
                inputPayload = str;
            } else {
                try {
                    inputPayload = objectMapper.writeValueAsString(body);
                } catch (Exception ignored) {
                }
            }
        }
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow execution completed",
                workflowService.executeWorkflow(id, inputPayload, authentication.getName())
        ));
    }

    @PostMapping("/{id}/retry-failed/{executionLogId}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<ExecutionResult>> retryFailedExecution(
            @PathVariable Long id,
            @PathVariable Long executionLogId,
            @RequestBody(required = false) Map<String, Object> body,
            Authentication authentication) {
        String payload = null;
        if (body != null && body.containsKey("payload")) {
            Object p = body.get("payload");
            payload = (p instanceof String s) ? s : p.toString();
        }
        return ResponseEntity.ok(ApiResponse.success(
                "Failed workflow execution retry initiated",
                workflowService.retryFailedExecution(id, executionLogId, payload, authentication.getName())
        ));
    }

    @GetMapping("/{id}/versions")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<WorkflowVersionResponse>>> getWorkflowVersions(@PathVariable Long id,
                                                                                          Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow versions fetched successfully",
                workflowService.getVersions(id, authentication.getName())
        ));
    }

    @PostMapping("/{id}/versions/{versionNumber}/restore")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowResponse>> restoreWorkflowVersion(@PathVariable Long id,
                                                                                @PathVariable Integer versionNumber,
                                                                                Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow version restored successfully",
                workflowService.restoreVersion(id, versionNumber, authentication.getName())
        ));
    }

    @GetMapping("/{id}/webhook")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowWebhookResponse>> getWorkflowWebhook(@PathVariable Long id,
                                                                                   Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow webhook fetched successfully",
                workflowService.getWebhook(id, authentication.getName())
        ));
    }

    @PostMapping("/{id}/simulate-webhook")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> simulateWebhook(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> body,
            Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Webhook simulation completed",
                workflowService.simulateWebhook(id, body, authentication.getName())
        ));
    }

    @GetMapping("/{id}/export")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowExportBlueprint>> exportWorkflow(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow blueprint exported successfully",
                workflowService.exportWorkflow(id, authentication.getName())
        ));
    }

    @PostMapping("/export-batch")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WorkflowBatchExportBundle>> exportWorkflowBatch(
            @RequestBody List<Long> ids,
            Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflows exported successfully",
                workflowService.exportWorkflows(ids, authentication.getName())
        ));
    }

    @PostMapping("/import-bundle")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<WorkflowResponse>>> importWorkflowBundle(
            @RequestBody Object rawPayload,
            Authentication authentication) {
        try {
            String rawJson = (rawPayload instanceof String s) ? s : objectMapper.writeValueAsString(rawPayload);
            return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                    "Workflow bundle imported successfully",
                    workflowService.importWorkflowBundle(rawJson, authentication.getName())
            ));
        } catch (Exception ex) {
            throw new IllegalArgumentException("Failed to read workflow import bundle: " + ex.getMessage(), ex);
        }
    }

    @PostMapping("/transform-preview")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<WebhookTransformPreviewResponse>> previewTransform(
            @RequestBody WebhookTransformPreviewRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                "Transform preview generated successfully",
                workflowService.previewWebhookTransform(request)
        ));
    }
}
