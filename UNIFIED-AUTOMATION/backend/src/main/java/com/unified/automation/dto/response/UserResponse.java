package com.unified.automation.dto.response;

import java.time.LocalDateTime;
import java.util.List;

public class UserResponse {

    private Long id;
    private String username;
    private String email;
    private String firstName;
    private String lastName;
    private String avatarUrl;
    private Long organizationId;
    private String organizationName;
    private String organizationSlug;
    private boolean enabled;
    private boolean isVerified;
    private String approvalStatus;
    private List<String> roles;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public UserResponse() {
    }

    public UserResponse(Long id,
                        String username,
                        String email,
                        String firstName,
                        String lastName,
                        String avatarUrl,
                        Long organizationId,
                        String organizationName,
                        String organizationSlug,
                        boolean enabled,
                        List<String> roles,
                        LocalDateTime createdAt,
                        LocalDateTime updatedAt) {
        this(id, username, email, firstName, lastName, avatarUrl, organizationId, organizationName, organizationSlug, enabled, enabled ? "APPROVED" : "PENDING", roles, createdAt, updatedAt);
    }

    public UserResponse(Long id,
                        String username,
                        String email,
                        String firstName,
                        String lastName,
                        String avatarUrl,
                        Long organizationId,
                        String organizationName,
                        String organizationSlug,
                        boolean enabled,
                        String approvalStatus,
                        List<String> roles,
                        LocalDateTime createdAt,
                        LocalDateTime updatedAt) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.firstName = firstName;
        this.lastName = lastName;
        this.avatarUrl = avatarUrl;
        this.organizationId = organizationId;
        this.organizationName = organizationName;
        this.organizationSlug = organizationSlug;
        this.enabled = enabled;
        this.approvalStatus = approvalStatus;
        this.isVerified = "APPROVED".equalsIgnoreCase(approvalStatus);
        this.roles = roles;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public Long getOrganizationId() {
        return organizationId;
    }

    public void setOrganizationId(Long organizationId) {
        this.organizationId = organizationId;
    }

    public String getOrganizationName() {
        return organizationName;
    }

    public void setOrganizationName(String organizationName) {
        this.organizationName = organizationName;
    }

    public String getOrganizationSlug() {
        return organizationSlug;
    }

    public void setOrganizationSlug(String organizationSlug) {
        this.organizationSlug = organizationSlug;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public String getApprovalStatus() {
        return approvalStatus != null ? approvalStatus : (enabled ? "APPROVED" : "PENDING");
    }

    public boolean isVerified() {
        return isVerified || "APPROVED".equalsIgnoreCase(approvalStatus);
    }

    public boolean getIsVerified() {
        return isVerified();
    }

    public void setVerified(boolean isVerified) {
        this.isVerified = isVerified;
    }

    public List<String> getRoles() {
        return roles;
    }

    public void setRoles(List<String> roles) {
        this.roles = roles;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
