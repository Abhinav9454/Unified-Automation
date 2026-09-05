package com.unified.automation.dto.response;

public record ApiKeyCreatedResponse(
        ApiKeyResponse apiKey,
        String plainTextKey
) {
}
