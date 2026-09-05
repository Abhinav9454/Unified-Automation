package com.unified.automation.service;

import com.unified.automation.dto.request.ChatHistoryMessage;
import com.unified.automation.dto.response.ChatResponse;
import com.unified.automation.entity.ExecutionLog;
import com.unified.automation.entity.User;
import com.unified.automation.repository.ExecutionLogRepository;
import com.unified.automation.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

@Service
public class ChatAssistantService {

    private static final Logger log = LoggerFactory.getLogger(ChatAssistantService.class);

    private final UserRepository userRepository;
    private final ExecutionLogRepository executionLogRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String geminiApiKey;
    private final String frontendUrl;
    private final String backendUrl;

    public ChatAssistantService(UserRepository userRepository,
                                ExecutionLogRepository executionLogRepository,
                                ObjectMapper objectMapper,
                                HttpClient httpClient,
                                @Value("${gemini.api-key:}") String geminiApiKey,
                                @Value("${app.frontend.url:http://localhost:5173}") String frontendUrl,
                                @Value("${app.backend.url:http://localhost:8080}") String backendUrl) {
        this.userRepository = userRepository;
        this.executionLogRepository = executionLogRepository;
        this.objectMapper = objectMapper;
        this.httpClient = httpClient;
        this.geminiApiKey = geminiApiKey;
        this.frontendUrl = frontendUrl;
        this.backendUrl = backendUrl;
    }

    @Transactional(readOnly = true)
    public CompletableFuture<ChatResponse> reply(String username, String message, List<ChatHistoryMessage> history) {
        if (message == null || message.trim().isEmpty()) {
            return CompletableFuture.completedFuture(new ChatResponse("How can I help you today?", List.of()));
        }
        User user = null;
        try {
            user = userRepository.findByUsername(username).orElse(null);
        } catch (Exception exception) {
            log.warn("Failed to load chat user context", exception);
        }
        String lower = message.toLowerCase(Locale.ROOT);
        String workspace = user != null && user.getOrganization() != null ? user.getOrganization().getName() : "your workspace";
        if (geminiApiKey != null && !geminiApiKey.isBlank() && user != null && user.getOrganization() != null) {
            return tryAiReply(user, message, history).thenApply(aiResponse -> aiResponse != null ? aiResponse : fallbackReply(lower, workspace));
        }
        return CompletableFuture.completedFuture(fallbackReply(lower, workspace));
    }

    private ChatResponse fallbackReply(String lower, String workspace) {
        if (containsAny(lower, "workflow", "automation", "designer", "model", "save")) {
            return new ChatResponse(
                    "To build an automation, open Workflows, choose New Workflow, drag tools into the designer, configure each node, then save. The platform syncs designer nodes into executable tasks automatically. For faster setup, use Templates and then edit the draft.",
                    List.of("Open workflow templates", "How do I execute a workflow?", "Why is my model not saving?")
            );
        }

        if (containsAny(lower, "api key", "apikey", "public api", "webhook", "trigger")) {
            return new ChatResponse(
                    "API keys let external apps trigger workflows securely. Go to Admin > API Keys, create a key, then call POST /api/public/workflows/{workflowId}/execute with X-API-Key and an optional JSON body. Keep keys private and rotate them if exposed.",
                    List.of("Show cURL example", "How do I create API keys?", "How do public triggers work?")
            );
        }

        if (containsAny(lower, "403", "forbidden", "permission", "role", "access")) {
            return new ChatResponse(
                    "A 403 usually means the user is logged in but does not have permission for that action, or the workflow belongs to another company workspace. Check the user's roles, organization, and whether the API call includes a valid Bearer token.",
                    List.of("Check user roles", "Open admin users", "Why workflows are isolated?")
            );
        }

        if (containsAny(lower, "500", "error", "failed", "bug", "not working")) {
            return new ChatResponse(
                    "For backend errors, first check Docker logs, then confirm the API route, payload shape, token, and database migrations. In this app, the dashboard health card and /api/actuator/health help confirm the backend is alive.",
                    List.of("Check backend health", "Open execution logs", "How to debug workflow runs?")
            );
        }

        if (containsAny(lower, "report", "analytics", "csv", "logs", "history")) {
            return new ChatResponse(
                    "Reports show workflow count, task count, success rate, and recent executions. You can export recent execution activity as CSV from Reports, and inspect detailed input/output/error payloads from workflow logs.",
                    List.of("Export CSV report", "Open task logs", "How is success rate calculated?")
            );
        }

        if (containsAny(lower, "company", "saas", "tenant", "organization", "client")) {
            return new ChatResponse(
                    "This build is multi-company SaaS ready. Each organization has isolated users, workflows, tasks, API keys, and reports. Super admins can manage companies; company admins manage their own workspace.",
                    List.of("Create company workspace", "Manage users", "Explain roles")
            );
        }

        if (containsAny(lower, "docker", "run", "start", "setup", "mysql")) {
            return new ChatResponse(
                    "Use docker compose up -d from the project root. Frontend runs on %s, backend on %s/api, and MySQL is mapped to port 3308 with the configured automation database."
                            .formatted(frontendUrl, backendUrl),
                    List.of("Check container status", "Backend health URL", "Default admin login")
            );
        }

        return new ChatResponse(
                "I can help you operate " + workspace + ": create workflows, troubleshoot saves/executions, explain API keys, guide reports, manage users, and debug common 403/500 issues. Ask me what you want to do next.",
                List.of("Create a workflow", "Use an API key", "Fix a 403 error", "Export reports")
        );
    }

    private boolean containsAny(String text, String... needles) {
        for (String needle : needles) {
            if (text.matches(".*\\b" + Pattern.quote(needle) + "\\w*\\b.*")) {
                return true;
            }
        }
        return false;
    }

    private CompletableFuture<ChatResponse> tryAiReply(User user, String message, List<ChatHistoryMessage> history) {
        try {
            List<ExecutionLog> logs = List.of();
            try {
                logs = executionLogRepository.findTop10ByWorkflowOrganizationIdOrderByStartedAtDesc(user.getOrganization().getId());
            } catch (Exception exception) {
                log.warn("Failed to load execution logs for assistant context", exception);
            }
            String body = objectMapper.writeValueAsString(Map.of(
                    "system_instruction", Map.of(
                            "parts", List.of(Map.of(
                                    "text", "You are the Unified Automation workflow assistant. Explain workflow failures and next steps in concise plain English."
                            ))
                    ),
                    "contents", buildConversationContents(message, history, summarizeLogs(logs))
            ));
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=" + geminiApiKey))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            return sendGeminiRequest(request, 0)
                    .thenApply(response -> parseGeminiResponse(response.body(), response.statusCode()))
                    .exceptionally(exception -> {
                        log.error("Failed to generate AI reply using Gemini API", exception);
                        return fallbackReply(normalizeForFallback(message), user.getOrganization().getName());
                    });
        } catch (Exception e) {
            log.error("Error preparing AI request", e);
            return CompletableFuture.completedFuture(fallbackReply(normalizeForFallback(message), user.getOrganization().getName()));
        }
    }

    private List<Map<String, Object>> buildConversationContents(String message,
                                                                List<ChatHistoryMessage> history,
                                                                String summarizedLogs) {
        List<ChatHistoryMessage> recentHistory = history == null ? List.of() : history.stream()
                .filter(item -> item != null && item.content() != null && !item.content().isBlank())
                .skip(Math.max(0, history.size() - 5L))
                .toList();

        List<Map<String, Object>> contents = recentHistory.stream()
                .map(item -> Map.<String, Object>of(
                        "role", "assistant".equalsIgnoreCase(item.role()) ? "model" : "user",
                        "parts", List.of(Map.of("text", truncate(item.content())))
                ))
                .collect(java.util.stream.Collectors.toCollection(java.util.ArrayList::new));

        contents.add(Map.of(
                "role", "user",
                "parts", List.of(
                        Map.of("text", "Recent execution logs: " + summarizedLogs),
                        Map.of("text", "User question: " + message)
                )
        ));
        return contents;
    }

    private CompletableFuture<HttpResponse<String>> sendGeminiRequest(HttpRequest request, int attempt) {
        return httpClient.sendAsync(request, HttpResponse.BodyHandlers.ofString())
                .thenCompose(response -> {
                    if (response.statusCode() == 429 && attempt < 2) {
                        long delayMs = (long) Math.pow(2, attempt) * 750L;
                        log.warn("Gemini rate limited request, retrying in {} ms", delayMs);
                        return CompletableFuture.supplyAsync(
                                () -> request,
                                CompletableFuture.delayedExecutor(delayMs, TimeUnit.MILLISECONDS)
                        ).thenCompose(ignored -> sendGeminiRequest(request, attempt + 1));
                    }
                    return CompletableFuture.completedFuture(response);
                });
    }

    private ChatResponse parseGeminiResponse(String body, int statusCode) {
        String lowerBody = normalizeForFallback(body);
        if (statusCode == 429) {
            log.warn("Gemini API rate limited the request: {}", body);
            return new ChatResponse(
                    "The AI assistant is temporarily rate limited by Gemini right now. Please try again in a few moments.",
                    List.of("Try again", "Open execution logs", "Check backend health")
            );
        }
        if (lowerBody.contains("quota") || lowerBody.contains("resource_exhausted")) {
            log.warn("Gemini API quota or resource exhaustion response: {}", body);
            return new ChatResponse(
                    "The AI assistant has hit its current Gemini quota limit. You can try again later or continue using the built-in workflow help suggestions.",
                    List.of("Open workflow templates", "Check backend health", "Use API keys")
            );
        }
        if (statusCode < 200 || statusCode >= 300) {
            log.warn("Gemini API returned non-success status: {}", statusCode);
            return null;
        }
        try {
            JsonNode root = objectMapper.readTree(body);
            JsonNode candidates = root.get("candidates");
            if (candidates != null && candidates.isArray() && !candidates.isEmpty()) {
                JsonNode parts = candidates.get(0).path("content").path("parts");
                if (parts.isArray() && !parts.isEmpty()) {
                    String text = parts.get(0).path("text").asText("");
                    if (!text.isBlank()) {
                        return new ChatResponse(
                                text,
                                List.of("Open execution logs", "Show failed workflow", "Create fix checklist")
                        );
                    }
                }
            }
            if (root.has("promptFeedback")) {
                log.warn("Gemini prompt feedback present: {}", root.get("promptFeedback"));
            }
        } catch (Exception exception) {
            log.error("Failed to parse Gemini response", exception);
        }
        return null;
    }

    private String summarizeLogs(List<ExecutionLog> logs) {
        if (logs == null || logs.isEmpty()) {
            return "No recent executions.";
        }
        return logs.stream()
                .map(log -> "workflow=%s task=%s status=%s error=%s input=%s".formatted(
                        log.getWorkflow() != null ? log.getWorkflow().getName() : "-",
                        log.getTask() != null ? log.getTask().getName() : "-",
                        log.getStatus(),
                        truncate(log.getErrorMessage()),
                        truncate(log.getInputData())
                ))
                .toList()
                .toString();
    }

    private String truncate(String value) {
        if (value == null || value.isBlank()) {
            return "-";
        }
        return value.length() <= 200 ? value : value.substring(0, 200) + "...";
    }

    private String normalizeForFallback(String value) {
        return value == null ? "" : value.toLowerCase(Locale.ROOT);
    }
}
