package com.unified.automation.controller;

import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.ApprovalRequestResponse;
import com.unified.automation.dto.response.PendingCountsResponse;
import com.unified.automation.service.ApprovalService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/approvals")
public class ApprovalController {

    private final ApprovalService approvalService;

    public ApprovalController(ApprovalService approvalService) {
        this.approvalService = approvalService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<ApprovalRequestResponse>>> getApprovals(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Approval requests fetched successfully",
                approvalService.getApprovals(authentication.getName())
        ));
    }

    @GetMapping("/pending-counts")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<PendingCountsResponse>> getPendingCounts(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Pending counts fetched successfully",
                approvalService.getPendingCounts(authentication.getName())
        ));
    }

    @PostMapping("/request-execution/{workflowId}")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<ApprovalRequestResponse>> requestExecution(
            @PathVariable Long workflowId,
            @RequestBody(required = false) Map<String, Object> body,
            Authentication authentication) {
        String inputPayload = null;
        if (body != null && !body.isEmpty()) {
            if (body.containsKey("inputPayload") && body.get("inputPayload") instanceof String str) {
                inputPayload = str;
            } else {
                try {
                    inputPayload = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(body);
                } catch (Exception ignored) {
                }
            }
        }
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow execution request submitted to Admin",
                approvalService.requestWorkflowExecution(workflowId, inputPayload, authentication.getName())
        ));
    }

    @PostMapping("/{id}/decision")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ApprovalRequestResponse>> decide(
            @PathVariable Long id,
            @RequestParam boolean approved,
            @RequestParam(required = false) String note,
            Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Approval decision saved",
                approvalService.decide(id, approved, note, authentication.getName())
        ));
    }
}
