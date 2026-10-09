package com.unified.automation.dto.request;

import java.util.List;
import java.util.Map;

public record WebhookTransformPreviewRequest(
        String samplePayload,
        List<FieldMappingRule> fieldMappings,
        Map<String, String> mappings,
        String extractPath
) {
    public record FieldMappingRule(
            String sourcePath,
            String targetField,
            String defaultValue
    ) {}
}
