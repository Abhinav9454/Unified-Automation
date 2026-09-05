package com.unified.automation.service;

import com.unified.automation.dto.request.ApiKeyCreateRequest;
import com.unified.automation.dto.response.ApiKeyCreatedResponse;
import com.unified.automation.dto.response.ApiKeyResponse;
import com.unified.automation.dto.response.ExecutionResult;
import com.unified.automation.entity.ApiKey;
import com.unified.automation.entity.User;
import com.unified.automation.entity.Workflow;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.exception.UnauthorizedException;
import com.unified.automation.repository.ApiKeyRepository;
import com.unified.automation.repository.UserRepository;
import com.unified.automation.repository.WorkflowRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class ApiKeyService {

    private static final String KEY_PREFIX = "ua_live_";

    private final ApiKeyRepository apiKeyRepository;
    private final UserRepository userRepository;
    private final WorkflowRepository workflowRepository;
    private final TaskExecutionService taskExecutionService;

    public ApiKeyService(ApiKeyRepository apiKeyRepository,
                         UserRepository userRepository,
                         WorkflowRepository workflowRepository,
                         TaskExecutionService taskExecutionService) {
        this.apiKeyRepository = apiKeyRepository;
        this.userRepository = userRepository;
        this.workflowRepository = workflowRepository;
        this.taskExecutionService = taskExecutionService;
    }

    public List<ApiKeyResponse> getApiKeys(String username) {
        User user = findUser(username);
        return apiKeyRepository.findByOrganizationIdOrderByCreatedAtDesc(user.getOrganization().getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public ApiKeyCreatedResponse createApiKey(ApiKeyCreateRequest request, String username) {
        User user = findUser(username);
        String plainTextKey = generatePlainTextKey();

        ApiKey apiKey = new ApiKey();
        apiKey.setOrganization(user.getOrganization());
        apiKey.setCreatedBy(user);
        apiKey.setName(request.name());
        apiKey.setKeyPrefix(plainTextKey.substring(0, Math.min(18, plainTextKey.length())));
        apiKey.setKeyHash(hashKey(plainTextKey));
        apiKey.setExpiresAt(request.expiresAt());
        apiKey.setActive(true);

        ApiKey saved = apiKeyRepository.save(apiKey);
        return new ApiKeyCreatedResponse(toResponse(saved), plainTextKey);
    }

    public ApiKeyResponse revokeApiKey(Long id, String username) {
        User user = findUser(username);
        ApiKey apiKey = apiKeyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("API key not found: " + id));
        if (!apiKey.getOrganization().getId().equals(user.getOrganization().getId())) {
            throw new ResourceNotFoundException("API key not found: " + id);
        }
        apiKey.setActive(false);
        return toResponse(apiKeyRepository.save(apiKey));
    }

    public ExecutionResult executeWorkflowWithApiKey(Long workflowId, String plainTextKey, String payloadJson) {
        ApiKey apiKey = validateApiKey(plainTextKey);
        Workflow workflow = workflowRepository.findById(workflowId)
                .orElseThrow(() -> new ResourceNotFoundException("Workflow not found: " + workflowId));
        if (!workflow.getOrganization().getId().equals(apiKey.getOrganization().getId())) {
            throw new ResourceNotFoundException("Workflow not found: " + workflowId);
        }

        apiKey.setLastUsedAt(LocalDateTime.now());
        apiKeyRepository.save(apiKey);
        return taskExecutionService.executeWorkflow(workflow, payloadJson);
    }

    private ApiKey validateApiKey(String plainTextKey) {
        if (plainTextKey == null || plainTextKey.isBlank()) {
            throw new UnauthorizedException("Missing X-API-Key header");
        }
        ApiKey apiKey = apiKeyRepository.findByKeyHash(hashKey(plainTextKey))
                .orElseThrow(() -> new UnauthorizedException("Invalid API key"));
        if (!apiKey.isActive()) {
            throw new UnauthorizedException("API key has been revoked");
        }
        if (apiKey.getExpiresAt() != null && apiKey.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new UnauthorizedException("API key has expired");
        }
        return apiKey;
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private String generatePlainTextKey() {
        String random = UUID.randomUUID() + ":" + UUID.randomUUID();
        return KEY_PREFIX + Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(random.getBytes(StandardCharsets.UTF_8));
    }

    private String hashKey(String plainTextKey) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(plainTextKey.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }

    private ApiKeyResponse toResponse(ApiKey apiKey) {
        return new ApiKeyResponse(
                apiKey.getId(),
                apiKey.getOrganization().getId(),
                apiKey.getOrganization().getName(),
                apiKey.getName(),
                apiKey.getKeyPrefix(),
                apiKey.isActive(),
                apiKey.getLastUsedAt(),
                apiKey.getExpiresAt(),
                apiKey.getCreatedAt()
        );
    }
}
