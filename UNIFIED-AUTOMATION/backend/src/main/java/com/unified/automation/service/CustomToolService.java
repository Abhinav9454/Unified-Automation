package com.unified.automation.service;

import com.unified.automation.dto.request.CustomToolRequest;
import com.unified.automation.dto.response.CustomToolResponse;
import com.unified.automation.entity.CustomTool;
import com.unified.automation.entity.User;
import com.unified.automation.repository.CustomToolRepository;
import com.unified.automation.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class CustomToolService {

    private final CustomToolRepository customToolRepository;
    private final UserRepository userRepository;

    public CustomToolService(CustomToolRepository customToolRepository, UserRepository userRepository) {
        this.customToolRepository = customToolRepository;
        this.userRepository = userRepository;
    }

    public List<CustomToolResponse> getActiveTools(String username) {
        User currentUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        Long organizationId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
        return customToolRepository.findActiveToolsForOrganization(organizationId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public CustomToolResponse createTool(String username, CustomToolRequest request) {
        User currentUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));
        CustomTool tool = new CustomTool();
        tool.setOrganization(currentUser.getOrganization());
        tool.setName(request.name());
        tool.setType(request.type().toUpperCase());
        tool.setCategory(request.category());
        tool.setDescription(request.description());
        tool.setDefaultConfig(request.defaultConfig());
        tool.setActive(true);
        return toResponse(customToolRepository.save(tool));
    }

    private CustomToolResponse toResponse(CustomTool tool) {
        return new CustomToolResponse(
                tool.getId(),
                tool.getName(),
                tool.getType(),
                tool.getCategory(),
                tool.getDescription(),
                tool.getDefaultConfig(),
                tool.isActive()
        );
    }
}
