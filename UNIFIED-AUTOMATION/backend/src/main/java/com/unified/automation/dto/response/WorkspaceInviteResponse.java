package com.unified.automation.dto.response;

import java.time.LocalDateTime;

public record WorkspaceInviteResponse(
        Long id,
        String email,
        String roleName,
        String status,
        String invitedByUsername,
        String inviteUrl,
        LocalDateTime expiresAt,
        LocalDateTime createdAt
) {
}
