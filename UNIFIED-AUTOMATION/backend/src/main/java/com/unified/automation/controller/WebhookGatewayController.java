package com.unified.automation.controller;

import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.ExecutionResult;
import com.unified.automation.service.WorkflowWebhookService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/hooks")
public class WebhookGatewayController {

    private final WorkflowWebhookService workflowWebhookService;

    public WebhookGatewayController(WorkflowWebhookService workflowWebhookService) {
        this.workflowWebhookService = workflowWebhookService;
    }

    @RequestMapping(
            value = "/{token}",
            method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH}
    )
    public ResponseEntity<ApiResponse<ExecutionResult>> executeWebhook(
            @PathVariable String token,
            @RequestParam(required = false) Map<String, String> queryParams,
            @RequestHeader(name = WorkflowWebhookService.SIGNATURE_HEADER, required = false) String signature,
            @RequestHeader(name = WorkflowWebhookService.TIMESTAMP_HEADER, required = false) String timestamp,
            @RequestBody(required = false) String rawBody) {
        return ResponseEntity.ok(ApiResponse.success(
                "Webhook workflow execution completed",
                workflowWebhookService.executeWebhook(token, rawBody, queryParams, signature, timestamp)
        ));
    }
}
