package com.unified.automation.controller;

import com.unified.automation.dto.request.CredentialCreateRequest;
import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.CredentialResponse;
import com.unified.automation.service.CredentialService;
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
@RequestMapping("/credentials")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class CredentialController {

    private final CredentialService credentialService;

    public CredentialController(CredentialService credentialService) {
        this.credentialService = credentialService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<CredentialResponse>>> getCredentials(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Credentials fetched successfully",
                credentialService.getCredentials(authentication.getName())
        ));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CredentialResponse>> createCredential(@Valid @RequestBody CredentialCreateRequest request,
                                                                            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Credential encrypted and saved successfully",
                        credentialService.createCredential(request, authentication.getName())
                ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<CredentialResponse>> revokeCredential(@PathVariable Long id,
                                                                            Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Credential revoked successfully",
                credentialService.revokeCredential(id, authentication.getName())
        ));
    }
}
