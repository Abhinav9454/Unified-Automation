package com.unified.automation.controller;

import com.unified.automation.dto.request.CustomToolRequest;
import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.CustomToolResponse;
import com.unified.automation.service.CustomToolService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/tools/catalog")
public class ToolCatalogController {

    private final CustomToolService customToolService;

    public ToolCatalogController(CustomToolService customToolService) {
        this.customToolService = customToolService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<List<CustomToolResponse>>> getTools(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("Tool catalog fetched successfully", customToolService.getActiveTools(authentication.getName())));
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<CustomToolResponse>> createTool(@Valid @RequestBody CustomToolRequest request,
                                                                      Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Custom tool created successfully", customToolService.createTool(authentication.getName(), request)));
    }
}
