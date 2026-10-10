package com.unified.automation.config;

import com.unified.automation.entity.CustomTool;
import com.unified.automation.entity.Organization;
import com.unified.automation.entity.Role;
import com.unified.automation.entity.User;
import com.unified.automation.repository.CustomToolRepository;
import com.unified.automation.repository.OrganizationRepository;
import com.unified.automation.repository.RoleRepository;
import com.unified.automation.repository.UserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

@Component
public class DataSeeder implements ApplicationRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final CustomToolRepository customToolRepository;
    private final PasswordEncoder passwordEncoder;

    @org.springframework.beans.factory.annotation.Value("${app.admin.default-username:admin}")
    private String adminUsername;

    @org.springframework.beans.factory.annotation.Value("${app.admin.default-password:admin123}")
    private String adminPassword;

    @org.springframework.beans.factory.annotation.Value("${app.admin.default-email:admin@unified-automation.local}")
    private String adminEmail;

    public DataSeeder(RoleRepository roleRepository,
                      UserRepository userRepository,
                      OrganizationRepository organizationRepository,
                      CustomToolRepository customToolRepository,
                      PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
        this.customToolRepository = customToolRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            Role userRole = ensureRole("ROLE_USER");
            Role adminRole = ensureRole("ROLE_ADMIN");
            Organization platform = ensurePlatformOrganization();

            userRepository.findByUsername(adminUsername).ifPresentOrElse(
                existing -> {
                    existing.setEnabled(true);
                    existing.setPassword(passwordEncoder.encode(adminPassword));
                    if (existing.getRoles() == null || existing.getRoles().isEmpty()) {
                        existing.setRoles(new HashSet<>(Set.of(userRole, adminRole)));
                    }
                    if (existing.getOrganization() == null) {
                        existing.setOrganization(platform);
                    }
                    userRepository.save(existing);
                },
                () -> {
                    User admin = new User();
                    admin.setOrganization(platform);
                    admin.setUsername(adminUsername);
                    admin.setEmail(adminEmail);
                    admin.setPassword(passwordEncoder.encode(adminPassword));
                    admin.setFirstName("System");
                    admin.setLastName("Administrator");
                    admin.setEnabled(true);
                    admin.setRoles(new HashSet<>(Set.of(userRole, adminRole)));
                    userRepository.save(admin);
                }
            );

            seedDefaultTools(platform);
        } catch (Exception e) {
            org.slf4j.LoggerFactory.getLogger(DataSeeder.class)
                    .warn("DataSeeder database initialization deferred or timed out: {}", e.getMessage());
        }
    }

    private void seedDefaultTools(Organization platform) {
        if (customToolRepository.count() == 0) {
            createTool(platform, "Slack Incident Notifier", "SLACK", "App Connectors",
                    "Dispatches emergency incident and deployment alerts to designated team Slack channels.",
                    "{\"channel\":\"#alerts\",\"message\":\"Incident Alert: {{input.error}}\"}");

            createTool(platform, "AI Customer Responder", "AI_PROMPT", "AI & Intelligence",
                    "Generates intelligent, tone-matched automated email or ticket replies using LLMs.",
                    "{\"prompt\":\"Respond politely and professionally to the following customer message:\\n\\n{{input.message}}\"}");

            createTool(platform, "GitHub Issue Creator", "GITHUB", "App Connectors",
                    "Automatically files bugs and tracked tasks in your GitHub project repository.",
                    "{\"owner\":\"unified-automation\",\"repo\":\"core\",\"title\":\"Bug Report: {{input.title}}\"}");

            createTool(platform, "HTTP JSON Data Enricher", "HTTP", "Triggers & APIs",
                    "Calls third-party REST services to look up customer metadata, IP details, or geo coordinates.",
                    "{\"url\":\"https://httpbin.org/json\",\"method\":\"GET\"}");
        }
    }

    private void createTool(Organization platform, String name, String type, String category, String description, String defaultConfig) {
        CustomTool tool = new CustomTool();
        tool.setOrganization(platform);
        tool.setName(name);
        tool.setType(type);
        tool.setCategory(category);
        tool.setDescription(description);
        tool.setDefaultConfig(defaultConfig);
        tool.setActive(true);
        customToolRepository.save(tool);
    }

    private Role ensureRole(String name) {
        return roleRepository.findByName(name).orElseGet(() -> {
            Role role = new Role();
            role.setName(name);
            return roleRepository.save(role);
        });
    }

    private Organization ensurePlatformOrganization() {
        return organizationRepository.findBySlug("platform").orElseGet(() -> {
            Organization organization = new Organization();
            organization.setName("Platform");
            organization.setSlug("platform");
            organization.setDomain("unified-automation.local");
            organization.setActive(true);
            return organizationRepository.save(organization);
        });
    }
}
