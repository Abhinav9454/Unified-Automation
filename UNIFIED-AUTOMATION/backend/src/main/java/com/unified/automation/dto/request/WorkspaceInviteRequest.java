package com.unified.automation.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record WorkspaceInviteRequest(
        @NotBlank @Email String email,
        @NotBlank String roleName
) {
}
