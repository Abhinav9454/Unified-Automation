package com.unified.automation.dto.response;

public record PendingCountsResponse(
        long pendingApprovals,
        long pendingUsers,
        long totalPending
) {
}
