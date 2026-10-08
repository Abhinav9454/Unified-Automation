package com.unified.automation.config;

import com.unified.automation.entity.Organization;
import com.unified.automation.entity.Role;
import com.unified.automation.entity.User;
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
                      PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        Role userRole = ensureRole("ROLE_USER");
        Role adminRole = ensureRole("ROLE_ADMIN");
        Organization platform = ensurePlatformOrganization();

        userRepository.findByUsername(adminUsername).ifPresentOrElse(
            existing -> {
                existing.setEnabled(true);
                existing.setRoles(new HashSet<>(Set.of(userRole, adminRole)));
                existing.setPassword(passwordEncoder.encode(adminPassword));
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
