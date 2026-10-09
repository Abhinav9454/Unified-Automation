package com.unified.automation.dto.response;

import java.util.List;

public record WorkflowBatchExportBundle(
        String bundleVersion,
        String exportedAt,
        String source,
        int totalWorkflows,
        List<WorkflowExportBlueprint> workflows
) {
}
