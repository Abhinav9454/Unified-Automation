package com.unified.automation.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.unified.automation.config.JwtAuthenticationFilter;
import com.unified.automation.config.SecurityConfig;
import com.unified.automation.dto.request.LoginRequest;
import com.unified.automation.dto.request.RefreshTokenRequest;
import com.unified.automation.entity.Role;
import com.unified.automation.entity.User;
import com.unified.automation.exception.GlobalExceptionHandler;
import com.unified.automation.repository.OrganizationRepository;
import com.unified.automation.repository.PasswordResetTokenRepository;
import com.unified.automation.repository.RoleRepository;
import com.unified.automation.repository.UserRepository;
import com.unified.automation.repository.WorkspaceInviteRepository;
import com.unified.automation.service.AuditLogService;
import com.unified.automation.service.AuthService;
import com.unified.automation.service.JwtService;
import com.unified.automation.service.LoginRateLimiterService;
import com.unified.automation.service.MongoUserDetailsService;
import com.unified.automation.service.SystemSettingsService;
import com.unified.automation.util.JwtUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AuthController.class)
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        GlobalExceptionHandler.class,
        AuthService.class,
        JwtService.class,
        JwtUtils.class,
        LoginRateLimiterService.class
})
@TestPropertySource(properties = {
        "jwt.secret=c2VjdXJlLXVuaWZpZWQtYXV0b21hdGlvbi1zZWNyZXQta2V5LTIwMjYtYXV0b21hdGlvbi1lbnRlcnByaXNlLXNlY3VyZS1hdXRoLWtleQ==",
        "jwt.access-token-expiration-ms=900000",
        "jwt.refresh-token-expiration-ms=604800000",
        "cors.allowed-origins=https://unified-automation.onrender.com,http://localhost:5173",
        "app.frontend.url=https://unified-automation.onrender.com",
        "app.admin.default-username=admin",
        "app.admin.default-password=admin123",
        "app.admin.default-email=admin@unified-automation.local"
})
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockBean
    private MongoUserDetailsService mongoUserDetailsService;

    @MockBean
    private UserRepository userRepository;

    @MockBean
    private RoleRepository roleRepository;

    @MockBean
    private OrganizationRepository organizationRepository;

    @MockBean
    private WorkspaceInviteRepository workspaceInviteRepository;

    @MockBean
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @MockBean
    private ObjectProvider<SystemSettingsService> systemSettingsServiceProvider;

    @MockBean
    private AuditLogService auditLogService;

    @BeforeEach
    void setUp() {
    }

    @Test
    @DisplayName("login_WithValidAdmin_WhenMongoDown_ReturnsToken")
    void login_WithValidAdmin_WhenMongoDown_ReturnsToken() throws Exception {
        // Simulate MongoDB Atlas downtime / connection refused / timeout
        when(mongoUserDetailsService.loadUserByUsername("admin"))
                .thenThrow(new DataAccessResourceFailureException("Mongo connection refused: timed out"));

        LoginRequest request = new LoginRequest("admin", "admin123");

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.message", is("Login successful")))
                .andExpect(jsonPath("$.data.accessToken", notNullValue()))
                .andExpect(jsonPath("$.data.refreshToken", notNullValue()))
                .andExpect(jsonPath("$.data.tokenType", is("Bearer")))
                .andExpect(jsonPath("$.data.expiresIn", is(900)))
                .andExpect(jsonPath("$.data.user.username", is("admin")))
                .andExpect(jsonPath("$.data.user.isVerified", is(true)))
                .andExpect(jsonPath("$.data.user.approvalStatus", is("APPROVED")));
    }

    @Test
    @DisplayName("login_WithWrongPassword_Returns401")
    void login_WithWrongPassword_Returns401() throws Exception {
        // Configure admin user with encoded password
        org.springframework.security.core.userdetails.UserDetails userDetails =
                org.springframework.security.core.userdetails.User.withUsername("admin")
                        .password(passwordEncoder.encode("admin123"))
                        .authorities("ROLE_ADMIN", "ROLE_USER")
                        .build();

        when(mongoUserDetailsService.loadUserByUsername("admin")).thenReturn(userDetails);

        LoginRequest wrongPasswordRequest = new LoginRequest("admin", "wrong-password-999");

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(wrongPasswordRequest)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", is("Invalid credentials")));
    }

    @Test
    @DisplayName("refreshToken_WithAccessToken_Returns400")
    void refreshToken_WithAccessToken_Returns400() throws Exception {
        // Generate an access token (which contains roles and type=access)
        User user = new User();
        user.setId(1L);
        user.setUsername("admin");
        Role role = new Role();
        role.setName("ROLE_ADMIN");
        user.setRoles(Set.of(role));

        String accessToken = jwtService.generateAccessToken(user);

        // Present access token to the /refresh-token endpoint
        RefreshTokenRequest request = new RefreshTokenRequest(accessToken);

        mockMvc.perform(post("/auth/refresh-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)));
    }

    @Test
    @DisplayName("cors_PreflightFromFrontendOrigin_Returns200")
    void cors_PreflightFromFrontendOrigin_Returns200() throws Exception {
        mockMvc.perform(options("/auth/login")
                        .header(HttpHeaders.ORIGIN, "https://unified-automation.onrender.com")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization,Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "https://unified-automation.onrender.com"))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true"));
    }
}
