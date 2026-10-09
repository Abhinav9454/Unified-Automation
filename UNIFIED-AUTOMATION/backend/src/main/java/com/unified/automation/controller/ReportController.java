package com.unified.automation.controller;

import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.service.ReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSummary(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Report summary fetched successfully",
                reportService.getSummary(authentication.getName())
        ));
    }

    @GetMapping("/workflows/{workflowId}/executions")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getWorkflowExecutionHistory(@PathVariable Long workflowId,
                                                                                              Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workflow execution history fetched successfully",
                reportService.getWorkflowExecutionHistory(workflowId, authentication.getName())
        ));
    }

    @GetMapping("/dlq")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getDlqLogs(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Dead letter queue logs fetched successfully",
                reportService.getDlqLogs(authentication.getName())
        ));
    }
}
