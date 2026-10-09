package com.unified.automation.dto.response;

import java.util.List;

public record WorkflowAiGenerateResponse(
        String name,
        String description,
        String definition,
        List<String> suggestedSteps,
        int nodeCount,
        int edgeCount
) {
}
