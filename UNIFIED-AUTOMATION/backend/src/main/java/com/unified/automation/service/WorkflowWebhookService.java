package com.unified.automation.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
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
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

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

    public ExecutionResult executeWebhook(String token, String rawBody, Map<String, String> queryParams, String signature, String timestamp) {
        WorkflowWebhook webhook = webhookRepository.findByTokenAndActiveTrue(token)
                .orElseThrow(() -> new ResourceNotFoundException("Webhook not found"));
        String payloadJson = resolveEffectiveWebhookPayload(rawBody, queryParams);
        validateSignature(webhook, payloadJson, signature, timestamp);
        webhook.setLastTriggeredAt(LocalDateTime.now());
        webhookRepository.save(webhook);
        return taskExecutionService.executeWorkflow(webhook.getWorkflow(), payloadJson);
    }

    public ExecutionResult executeWebhook(String token, JsonNode payload, String signature, String timestamp) {
        String payloadJson = serializePayload(payload);
        return executeWebhook(token, payloadJson, Map.of(), signature, timestamp);
    }

    public String resolveEffectiveWebhookPayload(String rawBody, Map<String, String> queryParams) {
        ObjectNode root = objectMapper.createObjectNode();

        if (queryParams != null && !queryParams.isEmpty()) {
            ObjectNode qNode = objectMapper.createObjectNode();
            queryParams.forEach((k, v) -> {
                root.put(k, v);
                qNode.put(k, v);
            });
            root.set("_queryParams", qNode);
        }

        if (rawBody != null && !rawBody.isBlank()) {
            String trimmed = rawBody.trim();
            if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
                try {
                    JsonNode parsed = objectMapper.readTree(trimmed);
                    if (parsed.isObject()) {
                        parsed.fields().forEachRemaining(entry -> root.set(entry.getKey(), entry.getValue()));
                    } else {
                        root.set("data", parsed);
                    }
                } catch (Exception ex) {
                    root.put("rawBody", trimmed);
                }
            } else if (trimmed.contains("=") && !trimmed.contains("\n")) {
                try {
                    String[] pairs = trimmed.split("&");
                    for (String pair : pairs) {
                        String[] kv = pair.split("=", 2);
                        String key = URLDecoder.decode(kv[0], StandardCharsets.UTF_8);
                        String value = kv.length > 1 ? URLDecoder.decode(kv[1], StandardCharsets.UTF_8) : "";
                        root.put(key, value);
                    }
                } catch (Exception ex) {
                    root.put("rawBody", trimmed);
                }
            } else {
                root.put("rawBody", trimmed);
            }
        }

        if (root.isEmpty()) {
            return "{}";
        }
        return root.toString();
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
        if (hasRole(user, "ROLE_ADMIN") || workflow.getOrganization().getId().equals(user.getOrganization().getId())) {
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
        if (signature == null || signature.isBlank()) {
            // Third-party webhook providers authenticate via the secure live token in URL.
            return;
        }

        if (timestamp == null || timestamp.isBlank()) {
            throw new IllegalArgumentException("Missing webhook timestamp header (X-UA-Timestamp)");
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

    public String signPayload(String signingSecret, String payloadJson, String timestamp) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal((timestamp + "." + payloadJson).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to generate webhook signature", exception);
        }
    }

    public Map<String, Object> simulateWebhook(Long workflowId, String username, String payloadJson, boolean bypassSignature, String customSignature, String customTimestamp) {
        User user = findUser(username);
        Workflow workflow = ensureVisible(workflowId, user);
        WorkflowWebhook webhook = ensureWebhook(workflow);

        long startMs = System.currentTimeMillis();
        String timestamp = (customTimestamp != null && !customTimestamp.isBlank())
                ? customTimestamp
                : String.valueOf(OffsetDateTime.now(ZoneOffset.UTC).toEpochSecond());

        String effectivePayload = (payloadJson == null || payloadJson.isBlank()) ? "{}" : payloadJson;
        String validSignature = signPayload(webhook.getSigningSecret(), effectivePayload, timestamp);
        String signatureToSend = (customSignature != null && !customSignature.isBlank()) ? customSignature : validSignature;

        boolean signatureValid = true;
        String signatureError = null;

        if (!bypassSignature) {
            try {
                validateSignature(webhook, effectivePayload, signatureToSend, timestamp);
            } catch (Exception ex) {
                signatureValid = false;
                signatureError = ex.getMessage();
            }
        }

        ExecutionResult executionResult = null;
        if (signatureValid) {
            webhook.setLastTriggeredAt(LocalDateTime.now());
            webhookRepository.save(webhook);
            executionResult = taskExecutionService.executeWorkflow(workflow, effectivePayload);
        }

        long durationMs = System.currentTimeMillis() - startMs;

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("workflowId", workflowId);
        result.put("workflowName", workflow.getName());
        result.put("token", webhook.getToken());
        result.put("webhookUrl", (webhookBaseUrl.endsWith("/") ? webhookBaseUrl.substring(0, webhookBaseUrl.length() - 1) : webhookBaseUrl) + "/" + webhook.getToken());
        result.put("signingSecret", webhook.getSigningSecret());
        result.put("timestamp", timestamp);
        result.put("signature", signatureToSend);
        result.put("expectedSignature", validSignature);
        result.put("signatureValid", signatureValid);
        result.put("signatureError", signatureError);
        result.put("durationMs", durationMs);

        Map<String, String> headers = new LinkedHashMap<>();
        headers.put("Content-Type", "application/json");
        headers.put(SIGNATURE_HEADER, signatureToSend);
        headers.put(TIMESTAMP_HEADER, timestamp);
        result.put("headersSent", headers);

        if (executionResult != null) {
            result.put("status", executionResult.getStatus().name());
            result.put("message", executionResult.getMessage());
            result.put("executionId", executionResult.getWorkflowExecutionLogId());
        } else {
            result.put("status", "REJECTED");
            result.put("message", "Webhook rejected by security gateway: " + signatureError);
        }

        return result;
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
