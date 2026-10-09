package com.unified.automation.service;

import com.unified.automation.dto.request.LoginRequest;
import com.unified.automation.dto.request.RefreshTokenRequest;
import com.unified.automation.dto.request.SignupRequest;
import com.unified.automation.dto.response.JwtResponse;
import com.unified.automation.dto.response.UserResponse;
import com.unified.automation.entity.Organization;
import com.unified.automation.entity.Role;
import com.unified.automation.entity.User;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.exception.UnauthorizedException;
import com.unified.automation.entity.WorkspaceInvite;
import com.unified.automation.entity.WorkspaceInviteStatus;
import com.unified.automation.repository.OrganizationRepository;
import com.unified.automation.repository.RoleRepository;
import com.unified.automation.repository.UserRepository;
import com.unified.automation.repository.WorkspaceInviteRepository;
import com.unified.automation.util.JwtUtils;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Service
@Transactional
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final OrganizationRepository organizationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;
    private final UserDetailsService userDetailsService;
    private final WorkspaceInviteRepository workspaceInviteRepository;
    private final AuditLogService auditLogService;

    public AuthService(AuthenticationManager authenticationManager,
                       UserRepository userRepository,
                       RoleRepository roleRepository,
                       OrganizationRepository organizationRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtils jwtUtils,
                       UserDetailsService userDetailsService,
                       WorkspaceInviteRepository workspaceInviteRepository,
                       AuditLogService auditLogService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.organizationRepository = organizationRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtils = jwtUtils;
        this.userDetailsService = userDetailsService;
        this.workspaceInviteRepository = workspaceInviteRepository;
        this.auditLogService = auditLogService;
    }

    public JwtResponse login(LoginRequest request) {
        User existingUser = userRepository.findByUsername(request.username()).orElse(null);
        if (existingUser != null && !existingUser.isEnabled()) {
            throw new UnauthorizedException("Your account is pending Admin approval. Please wait for the administrator to review and activate your account.");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.username(), request.password())
            );
        } catch (org.springframework.security.authentication.DisabledException exception) {
            throw new UnauthorizedException("Your account is pending Admin approval. Please wait for the administrator to review and activate your account.");
        } catch (Exception exception) {
            throw new UnauthorizedException("Invalid username or password");
        }

        User user = existingUser != null ? existingUser : userRepository.findByUsername(request.username())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return buildJwtResponse(user);
    }

    public JwtResponse signup(SignupRequest request) {
        if (userRepository.existsByUsername(request.username())) {
            throw new IllegalArgumentException("Username already exists");
        }
        if (userRepository.existsByEmail(request.email())) {
            throw new IllegalArgumentException("Email already exists");
        }

        WorkspaceInvite invite = null;
        if (request.inviteToken() != null && !request.inviteToken().isBlank()) {
            invite = workspaceInviteRepository.findByToken(request.inviteToken().trim())
                    .orElseThrow(() -> new IllegalArgumentException("Invalid invite token"));
            if (invite.getStatus() != WorkspaceInviteStatus.PENDING || invite.isAccepted()) {
                throw new IllegalArgumentException("This invite link is no longer valid or has already been used");
            }
            if (invite.getExpiresAt() != null && invite.getExpiresAt().isBefore(LocalDateTime.now())) {
                invite.setStatus(WorkspaceInviteStatus.EXPIRED);
                workspaceInviteRepository.save(invite);
                throw new IllegalArgumentException("This invite link has expired");
            }
        }

        Organization organization;
        Set<Role> assignedRoles = new HashSet<>();

        if (invite != null) {
            organization = invite.getOrganization();
            Role invitedRole = roleRepository.findByName(invite.getRoleName())
                    .orElseGet(() -> roleRepository.findByName("ROLE_USER").orElseThrow());
            assignedRoles.add(invitedRole);
        } else {
            Role userRole = roleRepository.findByName("ROLE_USER")
                    .orElseThrow(() -> new ResourceNotFoundException("Default role missing"));
            Role adminRole = roleRepository.findByName("ROLE_ADMIN")
                    .orElseThrow(() -> new ResourceNotFoundException("Admin role missing"));
            organization = resolveSignupOrganization(request);
            assignedRoles.addAll(Set.of(userRole, adminRole));
        }

        boolean isApproved = invite != null;
        User user = new User();
        user.setOrganization(organization);
        user.setUsername(request.username());
        user.setEmail(request.email());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setFirstName(request.firstName());
        user.setLastName(request.lastName());
        user.setEnabled(isApproved);
        user.setApprovalStatus(isApproved ? "APPROVED" : "PENDING");
        user.setRoles(assignedRoles);

        User savedUser = userRepository.save(user);

        if (invite != null) {
            invite.setAccepted(true);
            invite.setStatus(WorkspaceInviteStatus.ACCEPTED);
            invite.setAcceptedAt(LocalDateTime.now());
            workspaceInviteRepository.save(invite);
            auditLogService.record(savedUser, "INVITE_ACCEPTED", "WORKSPACE_INVITE", String.valueOf(invite.getId()), "Joined workspace " + organization.getName());
        } else {
            auditLogService.record(savedUser, "REGISTRATION_REQUESTED", "User", String.valueOf(savedUser.getId()),
                    "New user " + savedUser.getUsername() + " (" + savedUser.getEmail() + ") registered and is waiting for Admin approval.");
        }

        return buildJwtResponse(savedUser);
    }

    public JwtResponse refreshToken(RefreshTokenRequest request) {
        if (!jwtUtils.validateRefreshToken(request.refreshToken())) {
            throw new UnauthorizedException("Invalid or expired refresh token");
        }
        String username = jwtUtils.getUserNameFromJwtToken(request.refreshToken());
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return buildJwtResponse(user);
    }

    public UserResponse getCurrentUser(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return toUserResponse(user);
    }

    private JwtResponse buildJwtResponse(User user) {
        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getUsername());
        String accessToken = jwtUtils.generateAccessToken(user);
        String refreshToken = jwtUtils.generateRefreshToken(user.getUsername());
        return new JwtResponse(
                accessToken,
                refreshToken,
                "Bearer",
                jwtUtils.getAccessTokenExpirationMs(),
                jwtUtils.getRefreshTokenExpirationMs(),
                toUserResponse(user)
        );
    }

    private UserResponse toUserResponse(User user) {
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
                user.getRoles().stream().map(Role::getName).toList(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }

    private Organization resolveSignupOrganization(SignupRequest request) {
        if (isCompanySignup(request)) {
            String baseSlug = (request.organizationSlug() != null && !request.organizationSlug().isBlank())
                    ? request.organizationSlug().trim()
                    : request.organizationName().trim();
            String slug = ensureUniqueSlug(baseSlug);
            String name = request.organizationName().trim();
            if (organizationRepository.existsByName(name)) {
                name = name + " (" + slug + ")";
            }
            Organization organization = new Organization();
            organization.setName(name);
            organization.setSlug(slug);
            organization.setActive(true);
            return organizationRepository.save(organization);
        }

        // Auto personal workspace for the new user if no company was entered
        String baseName = (request.firstName() != null && !request.firstName().isBlank())
                ? request.firstName().trim() + "'s Workspace"
                : request.username().trim() + "'s Workspace";
        String baseSlug = request.username().trim() + "-workspace";
        String slug = ensureUniqueSlug(baseSlug);
        String name = baseName;
        if (organizationRepository.existsByName(name)) {
            name = name + " (" + slug + ")";
        }
        Organization organization = new Organization();
        organization.setName(name);
        organization.setSlug(slug);
        organization.setActive(true);
        return organizationRepository.save(organization);
    }

    private String ensureUniqueSlug(String base) {
        String clean = base.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        if (clean.isBlank()) {
            clean = "workspace";
        }
        String candidate = clean;
        int counter = 1;
        while (organizationRepository.existsBySlug(candidate)) {
            candidate = clean + "-" + (++counter);
        }
        return candidate;
    }

    private boolean isCompanySignup(SignupRequest request) {
        return request.organizationName() != null && !request.organizationName().isBlank();
    }
}
