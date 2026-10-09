package com.unified.automation.dto.response;

import java.util.List;
import java.util.Map;

public record WebhookTransformPreviewResponse(
        Map<String, Object> transformed,
        int fieldsMapped,
        List<String> warnings
) {
}
