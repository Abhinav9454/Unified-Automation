package com.unified.automation.dto.request;

import jakarta.validation.constraints.NotBlank;

public record CredentialCreateRequest(
        @NotBlank String name,
        @NotBlank String provider,
        @NotBlank String secret
) {
}
