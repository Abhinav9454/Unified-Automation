package com.unified.automation.controller;

import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.ApprovalRequestResponse;
import com.unified.automation.service.ApprovalService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/approvals")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class ApprovalController {

    private final ApprovalService approvalService;

    public ApprovalController(ApprovalService approvalService) {
        this.approvalService = approvalService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ApprovalRequestResponse>>> getApprovals(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("Approval requests fetched successfully", approvalService.getApprovals(authentication.getName())));
    }

    @PostMapping("/{id}/decision")
    public ResponseEntity<ApiResponse<ApprovalRequestResponse>> decide(@PathVariable Long id,
                                                                       @RequestParam boolean approved,
                                                                       @RequestParam(required = false) String note,
                                                                       Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("Approval decision saved", approvalService.decide(id, approved, note, authentication.getName())));
    }
}
