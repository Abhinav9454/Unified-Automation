package com.unified.automation.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.unified.automation.dto.response.ExecutionResult;
import com.unified.automation.dto.response.WorkflowWebhookResponse;
import com.unified.automation.entity.User;
import com.unified.automation.entity.Workflow;
import com.unified.automation.entity.WorkflowWebhook;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.repository.UserRepository;
import com.unified.automation.repository.WorkflowRepository;
import com.unified.automation.repository.WorkflowWebhookRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;

@Service
@Transactional
public class WorkflowWebhookService {
    public static final String SIGNATURE_HEADER = "X-UA-Signature";
    public static final String TIMESTAMP_HEADER = "X-UA-Timestamp";
    private static final long MAX_SIGNATURE_AGE_SECONDS = 300;

    private final WorkflowWebhookRepository webhookRepository;
    private final WorkflowRepository workflowRepository;
    private final UserRepository userRepository;
    private final TaskExecutionService taskExecutionService;
    private final ObjectMapper objectMapper;
    private final String webhookBaseUrl;
    private final SecureRandom secureRandom = new SecureRandom();

    public WorkflowWebhookService(WorkflowWebhookRepository webhookRepository,
                                  WorkflowRepository workflowRepository,
                                  UserRepository userRepository,
                                  TaskExecutionService taskExecutionService,
                                  ObjectMapper objectMapper,
                                  @Value("${webhook.public-base-url:http://localhost:8080/api/hooks}") String webhookBaseUrl) {
        this.webhookRepository = webhookRepository;
        this.workflowRepository = workflowRepository;
        this.userRepository = userRepository;
        this.taskExecutionService = taskExecutionService;
        this.objectMapper = objectMapper;
        this.webhookBaseUrl = webhookBaseUrl;
    }

    public WorkflowWebhookResponse getOrCreateWebhook(Long workflowId, String username) {
        User user = findUser(username);
        Workflow workflow = ensureVisible(workflowId, user);
        return toResponse(ensureWebhook(workflow));
    }

    public WorkflowWebhook ensureWebhook(Workflow workflow) {
        WorkflowWebhook webhook = webhookRepository.findByWorkflowId(workflow.getId()).orElseGet(() -> {
            WorkflowWebhook createdWebhook = new WorkflowWebhook();
            createdWebhook.setWorkflow(workflow);
            createdWebhook.setToken(generateToken());
            createdWebhook.setSigningSecret(generateSigningSecret());
            createdWebhook.setActive(true);
            return webhookRepository.save(createdWebhook);
        });

        if (webhook.getSigningSecret() == null || webhook.getSigningSecret().isBlank()) {
            webhook.setSigningSecret(generateSigningSecret());
            webhook = webhookRepository.save(webhook);
        }

        return webhook;
    }

    public ExecutionResult executeWebhook(String token, JsonNode payload, String signature, String timestamp) {
        WorkflowWebhook webhook = webhookRepository.findByTokenAndActiveTrue(token)
                .orElseThrow(() -> new ResourceNotFoundException("Webhook not found"));
        String payloadJson = serializePayload(payload);
        validateSignature(webhook, payloadJson, signature, timestamp);
        webhook.setLastTriggeredAt(LocalDateTime.now());
        webhookRepository.save(webhook);
        return taskExecutionService.executeWorkflow(webhook.getWorkflow(), payloadJson);
    }

    private String serializePayload(JsonNode payload) {
        if (payload == null || payload.isNull()) {
            return "{}";
        }
        try {
            return objectMapper.writeValueAsString(payload);
        } catch (Exception exception) {
            throw new IllegalArgumentException("Invalid JSON payload");
        }
    }

    private Workflow ensureVisible(Long workflowId, User user) {
        Workflow workflow = workflowRepository.findById(workflowId)
                .orElseThrow(() -> new ResourceNotFoundException("Workflow not found: " + workflowId));
        if (hasRole(user, "ROLE_SUPER_ADMIN") || workflow.getOrganization().getId().equals(user.getOrganization().getId())) {
            return workflow;
        }
        throw new ResourceNotFoundException("Workflow not found: " + workflowId);
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private boolean hasRole(User user, String roleName) {
        return user.getRoles().stream().anyMatch(role -> role.getName().equals(roleName));
    }

    private String generateToken() {
        byte[] bytes = new byte[24];
        secureRandom.nextBytes(bytes);
        return "wh_live_" + HexFormat.of().formatHex(bytes);
    }

    private String generateSigningSecret() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return "whsec_" + HexFormat.of().formatHex(bytes);
    }

    private void validateSignature(WorkflowWebhook webhook, String payloadJson, String signature, String timestamp) {
        if (signature == null || signature.isBlank() || timestamp == null || timestamp.isBlank()) {
            throw new IllegalArgumentException("Missing webhook signature headers");
        }

        long epochSeconds;
        try {
            epochSeconds = Long.parseLong(timestamp.trim());
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException("Invalid webhook timestamp");
        }

        long now = OffsetDateTime.now(ZoneOffset.UTC).toEpochSecond();
        if (Math.abs(now - epochSeconds) > MAX_SIGNATURE_AGE_SECONDS) {
            throw new IllegalArgumentException("Webhook signature has expired");
        }

        String expected = signPayload(webhook.getSigningSecret(), payloadJson, timestamp.trim());
        if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), signature.trim().getBytes(StandardCharsets.UTF_8))) {
            throw new IllegalArgumentException("Invalid webhook signature");
        }
    }

    private String signPayload(String signingSecret, String payloadJson, String timestamp) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal((timestamp + "." + payloadJson).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to generate webhook signature", exception);
        }
    }

    private WorkflowWebhookResponse toResponse(WorkflowWebhook webhook) {
        String base = webhookBaseUrl.endsWith("/") ? webhookBaseUrl.substring(0, webhookBaseUrl.length() - 1) : webhookBaseUrl;
        return new WorkflowWebhookResponse(
                webhook.getWorkflow().getId(),
                webhook.getToken(),
                base + "/" + webhook.getToken(),
                webhook.getSigningSecret(),
                SIGNATURE_HEADER,
                TIMESTAMP_HEADER,
                webhook.isActive(),
                webhook.getLastTriggeredAt(),
                webhook.getCreatedAt()
        );
    }
}
