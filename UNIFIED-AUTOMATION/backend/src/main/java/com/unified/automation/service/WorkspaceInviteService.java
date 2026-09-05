package com.unified.automation.service;

import com.unified.automation.dto.request.WorkspaceInviteRequest;
import com.unified.automation.dto.response.WorkspaceInviteResponse;
import com.unified.automation.entity.Role;
import com.unified.automation.entity.User;
import com.unified.automation.entity.WorkspaceInvite;
import com.unified.automation.entity.WorkspaceInviteStatus;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.repository.RoleRepository;
import com.unified.automation.repository.UserRepository;
import com.unified.automation.repository.WorkspaceInviteRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@Transactional
public class WorkspaceInviteService {

    private final WorkspaceInviteRepository workspaceInviteRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final AuditLogService auditLogService;
    private final String frontendUrl;

    public WorkspaceInviteService(WorkspaceInviteRepository workspaceInviteRepository,
                                  UserRepository userRepository,
                                  RoleRepository roleRepository,
                                  AuditLogService auditLogService,
                                  @Value("${app.frontend.url:http://localhost:5173}") String frontendUrl) {
        this.workspaceInviteRepository = workspaceInviteRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.auditLogService = auditLogService;
        this.frontendUrl = frontendUrl;
    }

    @Transactional(readOnly = true)
    public List<WorkspaceInviteResponse> getInvites(String username) {
        User user = findUser(username);
        expireOldInvites(user.getOrganization().getId());
        return workspaceInviteRepository.findByOrganizationIdOrderByCreatedAtDesc(user.getOrganization().getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public WorkspaceInviteResponse createInvite(WorkspaceInviteRequest request, String username) {
        User actor = findUser(username);
        String normalizedRole = normalizeRole(request.roleName(), actor);
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);

        if (workspaceInviteRepository.existsByOrganizationIdAndEmailIgnoreCaseAndStatus(
                actor.getOrganization().getId(),
                normalizedEmail,
                WorkspaceInviteStatus.PENDING
        )) {
            throw new IllegalArgumentException("An active invite already exists for this email");
        }

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalArgumentException("A user with this email already exists");
        }

        WorkspaceInvite invite = new WorkspaceInvite();
        invite.setOrganization(actor.getOrganization());
        invite.setInvitedBy(actor);
        invite.setEmail(normalizedEmail);
        invite.setRoleName(normalizedRole);
        invite.setToken("invite_" + UUID.randomUUID());
        invite.setTokenHash(hashToken(invite.getToken()));
        invite.setStatus(WorkspaceInviteStatus.PENDING);
        invite.setAccepted(false);
        invite.setExpiresAt(LocalDateTime.now().plusDays(7));

        WorkspaceInvite saved = workspaceInviteRepository.save(invite);
        auditLogService.record(actor, "INVITE_CREATED", "WORKSPACE_INVITE", String.valueOf(saved.getId()), normalizedEmail + " -> " + normalizedRole);
        return toResponse(saved);
    }

    public WorkspaceInviteResponse revokeInvite(Long id, String username) {
        User actor = findUser(username);
        WorkspaceInvite invite = ensureVisible(id, actor);
        if (invite.getStatus() == WorkspaceInviteStatus.REVOKED) {
            return toResponse(invite);
        }
        invite.setStatus(WorkspaceInviteStatus.REVOKED);
        invite.setRevokedAt(LocalDateTime.now());
        WorkspaceInvite saved = workspaceInviteRepository.save(invite);
        auditLogService.record(actor, "INVITE_REVOKED", "WORKSPACE_INVITE", String.valueOf(saved.getId()), saved.getEmail());
        return toResponse(saved);
    }

    private void expireOldInvites(Long organizationId) {
        List<WorkspaceInvite> invites = workspaceInviteRepository.findByOrganizationIdOrderByCreatedAtDesc(organizationId);
        LocalDateTime now = LocalDateTime.now();
        boolean changed = false;
        for (WorkspaceInvite invite : invites) {
            if (invite.getStatus() == WorkspaceInviteStatus.PENDING && invite.getExpiresAt() != null && invite.getExpiresAt().isBefore(now)) {
                invite.setStatus(WorkspaceInviteStatus.EXPIRED);
                changed = true;
            }
        }
        if (changed) {
            workspaceInviteRepository.saveAll(invites);
        }
    }

    private WorkspaceInvite ensureVisible(Long id, User actor) {
        WorkspaceInvite invite = workspaceInviteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invite not found: " + id));
        if (hasRole(actor, "ROLE_SUPER_ADMIN") || invite.getOrganization().getId().equals(actor.getOrganization().getId())) {
            return invite;
        }
        throw new ResourceNotFoundException("Invite not found: " + id);
    }

    private WorkspaceInviteResponse toResponse(WorkspaceInvite invite) {
        String base = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
        return new WorkspaceInviteResponse(
                invite.getId(),
                invite.getEmail(),
                invite.getRoleName(),
                invite.getStatus().name(),
                invite.getInvitedBy() != null ? invite.getInvitedBy().getUsername() : null,
                base + "/register?invite=" + invite.getToken(),
                invite.getExpiresAt(),
                invite.getCreatedAt()
        );
    }

    private String normalizeRole(String roleName, User actor) {
        String normalized = roleName == null ? "" : roleName.trim().toUpperCase(Locale.ROOT);
        Role role = roleRepository.findByName(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName));
        if ("ROLE_SUPER_ADMIN".equals(role.getName()) && !hasRole(actor, "ROLE_SUPER_ADMIN")) {
            throw new IllegalArgumentException("Only super admins can invite another super admin");
        }
        return role.getName();
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to hash invite token", exception);
        }
    }

    private boolean hasRole(User user, String roleName) {
        return user.getRoles().stream().anyMatch(role -> role.getName().equals(roleName));
    }
}
