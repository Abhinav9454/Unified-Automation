package com.unified.automation.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.ExecutionResult;
import com.unified.automation.service.WorkflowWebhookService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/hooks")
public class WebhookGatewayController {

    private final WorkflowWebhookService workflowWebhookService;

    public WebhookGatewayController(WorkflowWebhookService workflowWebhookService) {
        this.workflowWebhookService = workflowWebhookService;
    }

    @PostMapping("/{token}")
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
}
