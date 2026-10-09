package com.unified.automation.controller;

import com.unified.automation.dto.request.UserUpsertRequest;
import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.UserResponse;
import com.unified.automation.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("Users fetched successfully", userService.getAllUsers(authentication.getName())));
    }

    @GetMapping("/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getPendingUsers(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("Pending users fetched successfully", userService.getPendingUsers(authentication.getName())));
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> approveUser(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("User approved and activated successfully", userService.approveUser(id, authentication.getName())));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> rejectUser(@PathVariable Long id,
                                                                 @RequestBody(required = false) java.util.Map<String, String> body,
                                                                 Authentication authentication) {
        String reason = body != null && body.containsKey("reason") ? body.get("reason") : "Registration request declined by admin";
        return ResponseEntity.ok(ApiResponse.success("User rejected successfully", userService.rejectUser(id, reason, authentication.getName())));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> getUser(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("User fetched successfully", userService.getUserById(id, authentication.getName())));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> createUser(@Valid @RequestBody UserUpsertRequest request,
                                                                Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("User created successfully", userService.createUser(request, authentication.getName())));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> updateUser(@PathVariable Long id,
                                                                @Valid @RequestBody UserUpsertRequest request,
                                                                Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("User updated successfully", userService.updateUser(id, request, authentication.getName())));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteUser(@PathVariable Long id, Authentication authentication) {
        userService.deleteUser(id, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("User deleted successfully", null));
    }

    @PostMapping("/{id}/roles/{roleName}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> assignRole(@PathVariable Long id,
                                                                @PathVariable String roleName,
                                                                Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("Role assigned successfully", userService.assignRole(id, roleName, authentication.getName())));
    }

    @DeleteMapping("/{id}/roles/{roleName}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> removeRole(@PathVariable Long id,
                                                                @PathVariable String roleName,
                                                                Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success("Role removed successfully", userService.removeRole(id, roleName, authentication.getName())));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Current user fetched successfully",
                userService.getCurrentUser(authentication.getName())
        ));
    }

    @PutMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> updateCurrentUser(@Valid @RequestBody UserUpsertRequest request,
                                                                       Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.success(
                "Profile updated successfully",
                userService.updateCurrentUser(request, authentication.getName())
        ));
    }

    @PostMapping("/me/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(@Valid @RequestBody com.unified.automation.dto.request.ChangePasswordRequest request,
                                                             Authentication authentication) {
        userService.changePassword(authentication.getName(), request);
        return ResponseEntity.ok(ApiResponse.success("Password changed successfully", null));
    }
}
