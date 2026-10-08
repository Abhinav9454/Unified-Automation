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
        Role superAdminRole = ensureRole("ROLE_SUPER_ADMIN");
        Role editorRole = ensureRole("ROLE_EDITOR");
        Role viewerRole = ensureRole("ROLE_VIEWER");
        Organization platform = ensurePlatformOrganization();

        userRepository.findByUsername("admin").orElseGet(() -> {
            User admin = new User();
            admin.setOrganization(platform);
            admin.setUsername("admin");
            admin.setEmail("admin@unified-automation.local");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setFirstName("System");
            admin.setLastName("Administrator");
            admin.setEnabled(true);
            admin.setRoles(new HashSet<>(Set.of(userRole, adminRole, superAdminRole)));
            return userRepository.save(admin);
        });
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
