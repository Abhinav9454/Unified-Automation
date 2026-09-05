package com.unified.automation.controller;

import com.unified.automation.dto.request.WorkspaceInviteRequest;
import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.WorkspaceInviteResponse;
import com.unified.automation.service.WorkspaceInviteService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/invites")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class WorkspaceInviteController {

    private final WorkspaceInviteService workspaceInviteService;

    public WorkspaceInviteController(WorkspaceInviteService workspaceInviteService) {
        this.workspaceInviteService = workspaceInviteService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<WorkspaceInviteResponse>>> getInvites(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workspace invites fetched successfully",
                workspaceInviteService.getInvites(authentication.getName())
        ));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<WorkspaceInviteResponse>> createInvite(@Valid @RequestBody WorkspaceInviteRequest request,
                                                                             Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Workspace invite created successfully",
                        workspaceInviteService.createInvite(request, authentication.getName())
                ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<WorkspaceInviteResponse>> revokeInvite(@PathVariable Long id,
                                                                             Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Workspace invite revoked successfully",
                workspaceInviteService.revokeInvite(id, authentication.getName())
        ));
    }
}
