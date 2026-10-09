package com.unified.automation.service;

import com.unified.automation.dto.request.ChangePasswordRequest;
import com.unified.automation.dto.request.UserUpsertRequest;
import com.unified.automation.dto.response.UserResponse;
import com.unified.automation.entity.Organization;
import com.unified.automation.entity.Role;
import com.unified.automation.entity.User;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.exception.UnauthorizedException;
import com.unified.automation.repository.OrganizationRepository;
import com.unified.automation.repository.RoleRepository;
import com.unified.automation.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final OrganizationRepository organizationRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public UserService(UserRepository userRepository,
                       RoleRepository roleRepository,
                       OrganizationRepository organizationRepository,
                       PasswordEncoder passwordEncoder,
                       AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.organizationRepository = organizationRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    public List<UserResponse> getAllUsers(String currentUsername) {
        User currentUser = findUserByUsername(currentUsername);
        if (hasRole(currentUser, "ROLE_ADMIN")) {
            return userRepository.findAll().stream().map(this::toResponse).toList();
        }
        return userRepository.findByOrganizationIdOrderByCreatedAtDesc(currentUser.getOrganization().getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public UserResponse getUserById(Long id, String currentUsername) {
        return toResponse(ensureVisible(findUser(id), findUserByUsername(currentUsername)));
    }

    public UserResponse createUser(UserUpsertRequest request, String currentUsername) {
        validateCreateRequest(request);
        User currentUser = findUserByUsername(currentUsername);
        User user = new User();
        applyRequest(user, request, true, currentUser);
        return toResponse(userRepository.save(user));
    }

    public UserResponse updateUser(Long id, UserUpsertRequest request, String currentUsername) {
        User currentUser = findUserByUsername(currentUsername);
        User user = ensureVisible(findUser(id), currentUser);
        if (userRepository.existsByUsernameAndIdNot(request.getUsername(), id)) {
            throw new IllegalArgumentException("Username already exists");
        }
        if (userRepository.existsByEmailAndIdNot(request.getEmail(), id)) {
            throw new IllegalArgumentException("Email already exists");
        }
        applyRequest(user, request, false, currentUser);
        return toResponse(userRepository.save(user));
    }

    public void deleteUser(Long id, String currentUsername) {
        User user = ensureVisible(findUser(id), findUserByUsername(currentUsername));
        if ("admin".equalsIgnoreCase(user.getUsername())) {
            throw new IllegalArgumentException("Default admin user cannot be deleted");
        }
        userRepository.delete(user);
    }

    public UserResponse assignRole(Long id, String roleName, String currentUsername) {
        User currentUser = findUserByUsername(currentUsername);
        if ("ROLE_ADMIN".equals(roleName) && !hasRole(currentUser, "ROLE_ADMIN")) {
            throw new IllegalArgumentException("Only admins can assign ROLE_ADMIN");
        }
        User user = ensureVisible(findUser(id), currentUser);
        user.getRoles().add(findRole(roleName));
        return toResponse(userRepository.save(user));
    }

    public UserResponse removeRole(Long id, String roleName, String currentUsername) {
        User user = ensureVisible(findUser(id), findUserByUsername(currentUsername));
        user.getRoles().remove(findRole(roleName));
        if (user.getRoles().isEmpty()) {
            throw new IllegalArgumentException("User must have at least one role");
        }
        return toResponse(userRepository.save(user));
    }

    public UserResponse getCurrentUser(String username) {
        return toResponse(userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found")));
    }

    public UserResponse updateCurrentUser(UserUpsertRequest request, String username) {
        User user = findUserByUsername(username);
        if (userRepository.existsByUsernameAndIdNot(request.getUsername(), user.getId())) {
            throw new IllegalArgumentException("Username already exists");
        }
        if (userRepository.existsByEmailAndIdNot(request.getEmail(), user.getId())) {
            throw new IllegalArgumentException("Email already exists");
        }

        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setAvatarUrl(request.getAvatarUrl());

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        return toResponse(userRepository.save(user));
    }

    public void changePassword(String username, ChangePasswordRequest request) {
        User user = findUserByUsername(username);

        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }

        if (passwordEncoder.matches(request.newPassword(), user.getPassword())) {
            throw new IllegalArgumentException("New password must be different from current password");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        auditLogService.record(user, "PASSWORD_CHANGED", "User", String.valueOf(user.getId()), "Password changed by user " + username);
    }

    private void validateCreateRequest(UserUpsertRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new IllegalArgumentException("Username already exists");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already exists");
        }
    }

    private void applyRequest(User user, UserUpsertRequest request, boolean passwordRequired, User currentUser) {
        user.setOrganization(resolveOrganization(request, currentUser));
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setAvatarUrl(request.getAvatarUrl());
        user.setEnabled(request.getEnabled() == null || request.getEnabled());

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        } else if (passwordRequired) {
            throw new IllegalArgumentException("Password is required");
        }

        Set<String> roleNames = request.getRoleNames();
        if (roleNames == null || roleNames.isEmpty()) {
            user.setRoles(new HashSet<>(Set.of(findRole("ROLE_USER"))));
        } else {
            if (roleNames.contains("ROLE_ADMIN") && !hasRole(currentUser, "ROLE_ADMIN")) {
                throw new IllegalArgumentException("Only admins can assign ROLE_ADMIN");
            }
            user.setRoles(roleNames.stream().map(this::findRole).collect(Collectors.toSet()));
        }
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
    }

    private User findUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private Role findRole(String roleName) {
        return roleRepository.findByName(roleName)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName));
    }

    private Organization resolveOrganization(UserUpsertRequest request, User currentUser) {
        if (hasRole(currentUser, "ROLE_ADMIN") && request.getOrganizationId() != null) {
            return organizationRepository.findById(request.getOrganizationId())
                    .orElseThrow(() -> new ResourceNotFoundException("Organization not found: " + request.getOrganizationId()));
        }
        return currentUser.getOrganization();
    }

    private User ensureVisible(User target, User currentUser) {
        if (hasRole(currentUser, "ROLE_ADMIN")
                || target.getOrganization().getId().equals(currentUser.getOrganization().getId())) {
            return target;
        }
        throw new ResourceNotFoundException("User not found: " + target.getId());
    }

    private boolean hasRole(User user, String roleName) {
        return user.getRoles().stream().anyMatch(role -> role.getName().equals(roleName));
    }

    public List<UserResponse> getPendingUsers(String currentUsername) {
        User currentUser = findUserByUsername(currentUsername);
        if (!hasRole(currentUser, "ROLE_ADMIN")) {
            throw new UnauthorizedException("Only administrators can view pending registration requests");
        }
        return userRepository.findByEnabledFalseOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public UserResponse approveUser(Long id, String currentUsername) {
        User currentUser = findUserByUsername(currentUsername);
        if (!hasRole(currentUser, "ROLE_ADMIN")) {
            throw new UnauthorizedException("Only administrators can approve users");
        }
        User user = findUser(id);
        user.setEnabled(true);
        user.setApprovalStatus("APPROVED");
        User saved = userRepository.save(user);
        auditLogService.record(currentUser, "USER_APPROVED", "User", String.valueOf(user.getId()), "Approved and activated user: " + user.getUsername());
        return toResponse(saved);
    }

    public UserResponse rejectUser(Long id, String reason, String currentUsername) {
        User currentUser = findUserByUsername(currentUsername);
        if (!hasRole(currentUser, "ROLE_ADMIN")) {
            throw new UnauthorizedException("Only administrators can reject users");
        }
        User user = findUser(id);
        user.setEnabled(false);
        user.setApprovalStatus("REJECTED");
        User saved = userRepository.save(user);
        auditLogService.record(currentUser, "USER_REJECTED", "User", String.valueOf(user.getId()), "Rejected user: " + user.getUsername() + " Reason: " + reason);
        return toResponse(saved);
    }

    private UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                user.getAvatarUrl(),
                user.getOrganization().getId(),
                user.getOrganization().getName(),
                user.getOrganization().getSlug(),
                user.isEnabled(),
                user.getApprovalStatus(),
                user.getRoles().stream().map(Role::getName).toList(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
