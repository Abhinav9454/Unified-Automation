package com.unified.automation.controller;

import com.unified.automation.dto.request.ApiKeyCreateRequest;
import com.unified.automation.dto.response.ApiKeyCreatedResponse;
import com.unified.automation.dto.response.ApiKeyResponse;
import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.service.ApiKeyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api-keys")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class ApiKeyController {

    private final ApiKeyService apiKeyService;

    public ApiKeyController(ApiKeyService apiKeyService) {
        this.apiKeyService = apiKeyService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ApiKeyResponse>>> getApiKeys(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("API keys fetched successfully", apiKeyService.getApiKeys(authentication.getName())));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ApiKeyCreatedResponse>> createApiKey(@Valid @RequestBody ApiKeyCreateRequest request,
                                                                           Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("API key created successfully", apiKeyService.createApiKey(request, authentication.getName())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<ApiKeyResponse>> revokeApiKey(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("API key revoked successfully", apiKeyService.revokeApiKey(id, authentication.getName())));
    }
}
