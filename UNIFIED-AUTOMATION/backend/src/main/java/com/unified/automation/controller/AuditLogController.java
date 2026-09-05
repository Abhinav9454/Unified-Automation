package com.unified.automation.controller;

import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.AuditLogResponse;
import com.unified.automation.service.AuditLogService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/audit-logs")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class AuditLogController {

    private final AuditLogService auditLogService;

    public AuditLogController(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<AuditLogResponse>>> getAuditLogs(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Audit logs fetched successfully",
                auditLogService.getAuditLogs(authentication.getName())
        ));
    }

    @GetMapping(value = "/export", produces = "text/csv")
    public ResponseEntity<String> exportAuditLogs(Authentication authentication) {
        String csv = auditLogService.exportAuditLogsCsv(authentication.getName());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=unified-automation-audit-logs.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv);
    }
}
