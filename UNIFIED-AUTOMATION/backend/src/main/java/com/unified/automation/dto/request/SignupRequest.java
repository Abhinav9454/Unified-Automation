package com.unified.automation.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SignupRequest(
        @NotBlank String username,
        @Email @NotBlank String email,
        @NotBlank @Size(min = 6) String password,
        String firstName,
        String lastName,
        String organizationName,
        String organizationSlug,
        String inviteToken
) {
}
