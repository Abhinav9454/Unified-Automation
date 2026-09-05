package com.unified.automation.controller;

import com.unified.automation.dto.request.SystemSettingsRequest;
import com.unified.automation.dto.request.SmtpTestRequest;
import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.SystemSettingsResponse;
import com.unified.automation.service.ExecutionLogRetentionService;
import com.unified.automation.service.SystemSettingsService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/settings")
@PreAuthorize("hasRole('ADMIN') or hasRole('SUPER_ADMIN')")
public class SystemSettingsController {

    private final SystemSettingsService systemSettingsService;
    private final ExecutionLogRetentionService executionLogRetentionService;

    public SystemSettingsController(SystemSettingsService systemSettingsService,
                                    ExecutionLogRetentionService executionLogRetentionService) {
        this.systemSettingsService = systemSettingsService;
        this.executionLogRetentionService = executionLogRetentionService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<SystemSettingsResponse>> getSettings() {
        return ResponseEntity.ok(ApiResponse.success("System settings fetched successfully", systemSettingsService.getSettings()));
    }

    @PutMapping
    public ResponseEntity<ApiResponse<SystemSettingsResponse>> updateSettings(@Valid @RequestBody SystemSettingsRequest request) {
        return ResponseEntity.ok(ApiResponse.success("System settings updated successfully", systemSettingsService.updateSettings(request)));
    }

    @GetMapping("/timezones")
    public ResponseEntity<ApiResponse<List<String>>> getTimezones() {
        return ResponseEntity.ok(ApiResponse.success(
                "Timezones fetched successfully",
                systemSettingsService.getAvailableTimezones()
        ));
    }

    @PostMapping("/test-smtp")
    public ResponseEntity<ApiResponse<Void>> testSmtpConnection(@Valid @RequestBody SmtpTestRequest request) {
        systemSettingsService.testSmtpConnection(request);
        return ResponseEntity.ok(ApiResponse.success("Test email sent successfully", null));
    }

    @PostMapping("/execution-logs/prune")
    public ResponseEntity<ApiResponse<Long>> pruneExecutionLogs(@RequestParam(defaultValue = "30") int retentionDays) {
        long deleted = executionLogRetentionService.pruneOldLogs(retentionDays);
        return ResponseEntity.ok(ApiResponse.success(
                "Execution logs pruned successfully",
                deleted
        ));
    }
}
