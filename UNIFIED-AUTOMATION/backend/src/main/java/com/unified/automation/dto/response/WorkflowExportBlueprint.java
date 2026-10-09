package com.unified.automation.dto.response;

import java.util.List;

public record WorkflowExportBlueprint(
        String blueprintVersion,
        String exportedAt,
        String source,
        String name,
        String description,
        String status,
        Object definition,
        int nodeCount,
        int edgeCount,
        List<String> stepNames
) {
}
