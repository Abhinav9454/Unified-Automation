package com.unified.automation.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.ExecutionResult;
import com.unified.automation.service.ApiKeyService;
import com.unified.automation.service.WorkflowWebhookService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/public")
public class PublicAutomationController {

    private final ApiKeyService apiKeyService;
    private final WorkflowWebhookService workflowWebhookService;
    private final ObjectMapper objectMapper;

    public PublicAutomationController(ApiKeyService apiKeyService,
                                      WorkflowWebhookService workflowWebhookService,
                                      ObjectMapper objectMapper) {
        this.apiKeyService = apiKeyService;
        this.workflowWebhookService = workflowWebhookService;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/hooks/{token}")
    public ResponseEntity<ApiResponse<ExecutionResult>> executeWebhook(
            @PathVariable String token,
            @RequestHeader(name = WorkflowWebhookService.SIGNATURE_HEADER, required = false) String signature,
            @RequestHeader(name = WorkflowWebhookService.TIMESTAMP_HEADER, required = false) String timestamp,
            @RequestBody(required = false) JsonNode payload) {
        return ResponseEntity.ok(ApiResponse.success(
                "Webhook workflow execution completed",
                workflowWebhookService.executeWebhook(token, payload, signature, timestamp)
        ));
    }

    @PostMapping("/workflows/{workflowId}/execute")
    public ResponseEntity<ApiResponse<ExecutionResult>> executeWorkflow(
            @PathVariable Long workflowId,
            @RequestHeader(name = "X-API-Key", required = false) String apiKey,
            @RequestBody(required = false) JsonNode payload) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow execution completed",
                apiKeyService.executeWorkflowWithApiKey(workflowId, apiKey, serializePayload(payload))
        ));
    }

    private String serializePayload(JsonNode payload) {
        if (payload == null || payload.isNull()) {
            return "{}";
        }
        try {
            return objectMapper.writeValueAsString(payload);
        } catch (Exception exception) {
            throw new IllegalArgumentException("Invalid JSON payload");
        }
    }
}
