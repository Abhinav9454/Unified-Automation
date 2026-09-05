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
import com.unified.automation.repository.OrganizationRepository;
import com.unified.automation.repository.RoleRepository;
import com.unified.automation.repository.UserRepository;
import com.unified.automation.util.JwtUtils;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

    public AuthService(AuthenticationManager authenticationManager,
                       UserRepository userRepository,
                       RoleRepository roleRepository,
                       OrganizationRepository organizationRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtils jwtUtils,
                       UserDetailsService userDetailsService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.organizationRepository = organizationRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtils = jwtUtils;
        this.userDetailsService = userDetailsService;
    }

    public JwtResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.username(), request.password())
            );
        } catch (Exception exception) {
            throw new UnauthorizedException("Invalid username or password");
        }

        User user = userRepository.findByUsername(request.username())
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

        Role userRole = roleRepository.findByName("ROLE_USER")
                .orElseThrow(() -> new ResourceNotFoundException("Default role missing"));
        Role adminRole = roleRepository.findByName("ROLE_ADMIN")
                .orElseThrow(() -> new ResourceNotFoundException("Admin role missing"));
        Organization organization = resolveSignupOrganization(request);

        User user = new User();
        user.setOrganization(organization);
        user.setUsername(request.username());
        user.setEmail(request.email());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setFirstName(request.firstName());
        user.setLastName(request.lastName());
        user.setEnabled(true);
        user.setRoles(isCompanySignup(request) ? Set.of(userRole, adminRole) : Set.of(userRole));

        return buildJwtResponse(userRepository.save(user));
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
            String slug = request.organizationSlug().trim().toLowerCase();
            if (organizationRepository.existsBySlug(slug)) {
                throw new IllegalArgumentException("Organization slug already exists");
            }
            Organization organization = new Organization();
            organization.setName(request.organizationName().trim());
            organization.setSlug(slug);
            organization.setActive(true);
            return organizationRepository.save(organization);
        }

        return organizationRepository.findBySlug("platform")
                .orElseThrow(() -> new ResourceNotFoundException("Platform organization missing"));
    }

    private boolean isCompanySignup(SignupRequest request) {
        return request.organizationName() != null && !request.organizationName().isBlank()
                && request.organizationSlug() != null && !request.organizationSlug().isBlank();
    }
}
