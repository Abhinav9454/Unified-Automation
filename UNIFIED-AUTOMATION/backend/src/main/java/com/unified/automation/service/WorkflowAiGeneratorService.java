package com.unified.automation.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.unified.automation.dto.request.WorkflowAiGenerateRequest;
import com.unified.automation.dto.response.WorkflowAiGenerateResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class WorkflowAiGeneratorService {

    private static final Logger log = LoggerFactory.getLogger(WorkflowAiGeneratorService.class);

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String geminiApiKey;

    public WorkflowAiGeneratorService(ObjectMapper objectMapper,
                                      HttpClient httpClient,
                                      @Value("${gemini.api-key:}") String geminiApiKey) {
        this.objectMapper = objectMapper;
        this.httpClient = httpClient;
        this.geminiApiKey = geminiApiKey;
    }

    public WorkflowAiGenerateResponse generateWorkflow(WorkflowAiGenerateRequest request, String username) {
        String prompt = request.prompt().trim();
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            try {
                WorkflowAiGenerateResponse aiResult = tryGeminiGenerate(prompt);
                if (aiResult != null) {
                    return aiResult;
                }
            } catch (Exception ex) {
                log.warn("Gemini workflow generation fallback triggered: {}", ex.getMessage());
            }
        }
        return generateRuleBasedWorkflow(prompt);
    }

    private WorkflowAiGenerateResponse tryGeminiGenerate(String userPrompt) {
        try {
            String systemPrompt = """
                You are the Unified Automation Expert Architect. Convert natural language requests into production DAG workflows.
                Return ONLY a JSON object (no markdown formatting, no backticks) with:
                - "name": Concise title
                - "description": 1-2 sentence overview
                - "suggestedSteps": array of step names in order
                - "definition": object containing:
                  - "nodes": array of { "id": "node-1", "position": { "x": 100, "y": 140 }, "type": "automation", "data": { "label": "...", "type": "...", "config": "{...}" } }
                  - "edges": array of { "id": "e-1-2", "source": "node-1", "target": "node-2", "animated": true }
                Supported node types: WEBHOOK, CRON_TRIGGER, HTTP, CONDITION, LOOP, DELAY, TRANSFORM, EMAIL, DATABASE, SCRIPT, APPROVAL, NOTIFICATION, SUB_WORKFLOW, SLACK, DISCORD, TELEGRAM, GITHUB, GOOGLE_SHEETS, AI_PROMPT, AI_SUMMARIZE, AI_EXTRACT.
                Position nodes horizontally spaced by 260px (x: 100 + i * 260, y: 140).
                """;

            String requestBody = objectMapper.writeValueAsString(Map.of(
                    "system_instruction", Map.of("parts", List.of(Map.of("text", systemPrompt))),
                    "contents", List.of(Map.of(
                            "role", "user",
                            "parts", List.of(Map.of("text", "Generate workflow for: " + userPrompt))
                    ))
            ));

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create("https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=" + geminiApiKey))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                    .timeout(Duration.ofSeconds(20))
                    .build();

            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                JsonNode root = objectMapper.readTree(response.body());
                JsonNode candidates = root.path("candidates");
                if (candidates.isArray() && !candidates.isEmpty()) {
                    String rawText = candidates.get(0).path("content").path("parts").get(0).path("text").asText("");
                    return parseAiWorkflowJson(rawText);
                }
            }
        } catch (Exception e) {
            log.warn("Gemini call failed: {}", e.getMessage());
        }
        return null;
    }

    private WorkflowAiGenerateResponse parseAiWorkflowJson(String rawText) {
        try {
            String cleaned = rawText.trim();
            if (cleaned.startsWith("```json")) {
                cleaned = cleaned.substring(7);
            } else if (cleaned.startsWith("```")) {
                cleaned = cleaned.substring(3);
            }
            if (cleaned.endsWith("```")) {
                cleaned = cleaned.substring(0, cleaned.length() - 3);
            }
            cleaned = cleaned.trim();

            JsonNode parsed = objectMapper.readTree(cleaned);
            String name = parsed.path("name").asText("AI Generated Workflow");
            String description = parsed.path("description").asText("Automated workflow generated by AI Copilot.");

            List<String> suggestedSteps = new ArrayList<>();
            JsonNode stepsNode = parsed.path("suggestedSteps");
            if (stepsNode.isArray()) {
                stepsNode.forEach(s -> suggestedSteps.add(s.asText()));
            }

            JsonNode defNode = parsed.path("definition");
            String definitionString;
            int nodeCount = 0;
            int edgeCount = 0;

            if (defNode.isObject() && defNode.has("nodes")) {
                definitionString = objectMapper.writeValueAsString(defNode);
                nodeCount = defNode.path("nodes").size();
                edgeCount = defNode.path("edges").size();
            } else {
                return null;
            }

            return new WorkflowAiGenerateResponse(
                    name,
                    description,
                    definitionString,
                    suggestedSteps,
                    nodeCount,
                    edgeCount
            );
        } catch (Exception ex) {
            log.warn("Failed to parse AI output into workflow: {}", ex.getMessage());
            return null;
        }
    }

    public WorkflowAiGenerateResponse generateRuleBasedWorkflow(String prompt) {
        String lower = prompt.toLowerCase(Locale.ROOT);

        List<NodeDef> sequence = new ArrayList<>();
        List<String> stepLabels = new ArrayList<>();

        // 1. Determine Trigger
        if (lower.contains("cron") || lower.contains("schedule") || lower.contains("daily") || lower.contains("every hour") || lower.contains("at 9")) {
            sequence.add(new NodeDef("CRON_TRIGGER", "Schedule Trigger", "{\"cronExpression\":\"0 0 9 * * ?\"}"));
            stepLabels.add("Schedule Trigger (Daily 9AM)");
        } else if (lower.contains("http") || lower.contains("fetch api") || lower.contains("poll")) {
            sequence.add(new NodeDef("HTTP", "HTTP Ingest", "{\"url\":\"https://api.example.com/data\",\"method\":\"GET\"}"));
            stepLabels.add("HTTP Ingest");
        } else {
            sequence.add(new NodeDef("WEBHOOK", "Webhook Ingest", "{\"event\":\"inbound_event\"}"));
            stepLabels.add("Webhook Ingest");
        }

        // 2. Middle Steps: AI, Condition, Transform, Delay
        if (lower.contains("ai") || lower.contains("gemini") || lower.contains("summarize") || lower.contains("sentiment") || lower.contains("analyze") || lower.contains("triage")) {
            if (lower.contains("summarize")) {
                sequence.add(new NodeDef("AI_SUMMARIZE", "Gemini Summarizer", "{\"textToSummarize\":\"{{input.body}}\"}"));
                stepLabels.add("Gemini Summarizer");
            } else if (lower.contains("extract")) {
                sequence.add(new NodeDef("AI_EXTRACT", "AI Key Fields Extractor", "{\"text\":\"{{input.content}}\",\"fields\":[\"customer\",\"issue\",\"urgency\"]}"));
                stepLabels.add("AI Entity Extractor");
            } else {
                sequence.add(new NodeDef("AI_PROMPT", "Gemini Reasoning", "{\"prompt\":\"Analyze sentiment and summarize key points of: {{input}}\"}"));
                stepLabels.add("Gemini AI Analysis");
            }
        }

        if (lower.contains("condition") || lower.contains("if") || lower.contains("check") || lower.contains("filter")) {
            sequence.add(new NodeDef("CONDITION", "Priority Check", "{\"path\":\"urgency\",\"equals\":\"high\"}"));
            stepLabels.add("Priority Filter");
        }

        if (lower.contains("delay") || lower.contains("wait") || lower.contains("pause")) {
            sequence.add(new NodeDef("DELAY", "Wait Delay", "{\"durationSeconds\":60}"));
            stepLabels.add("Wait 60s");
        }

        if (lower.contains("transform") || lower.contains("format") || lower.contains("map")) {
            sequence.add(new NodeDef("TRANSFORM", "Shape Payload", "{\"template\":\"Formatted Output: {{input}}\"}"));
            stepLabels.add("Data Transform");
        }

        // 3. Actions / App Connectors
        boolean hasAction = false;
        if (lower.contains("slack")) {
            sequence.add(new NodeDef("SLACK", "Slack Notification", "{\"channel\":\"#alerts\",\"message\":\"Automated workflow alert: {{input}}\"}"));
            stepLabels.add("Slack Alert");
            hasAction = true;
        }

        if (lower.contains("discord")) {
            sequence.add(new NodeDef("DISCORD", "Discord Webhook", "{\"content\":\"Automated update: {{input}}\"}"));
            stepLabels.add("Discord Webhook");
            hasAction = true;
        }

        if (lower.contains("telegram")) {
            sequence.add(new NodeDef("TELEGRAM", "Telegram Dispatch", "{\"chatId\":\"12345678\",\"text\":\"Alert: {{input}}\"}"));
            stepLabels.add("Telegram Message");
            hasAction = true;
        }

        if (lower.contains("github") || lower.contains("issue")) {
            sequence.add(new NodeDef("GITHUB", "GitHub Create Issue", "{\"owner\":\"org\",\"repo\":\"app\",\"title\":\"Workflow Issue: {{input.title}}\"}"));
            stepLabels.add("Create GitHub Issue");
            hasAction = true;
        }

        if (lower.contains("sheet") || lower.contains("excel") || lower.contains("spreadsheet")) {
            sequence.add(new NodeDef("GOOGLE_SHEETS", "Append to Sheets", "{\"spreadsheetId\":\"sheet-demo\",\"values\":[\"{{input.id}}\",\"{{input.status}}\"]}"));
            stepLabels.add("Google Sheets Record");
            hasAction = true;
        }

        if (lower.contains("email") || lower.contains("mail")) {
            sequence.add(new NodeDef("EMAIL", "Send Email", "{\"to\":\"user@example.com\",\"subject\":\"Workflow Notification\",\"template\":\"Hello, your task is processed: {{input}}\"}"));
            stepLabels.add("Send Notification Email");
            hasAction = true;
        }

        // Fallback default action if no connector was mentioned
        if (!hasAction) {
            if (sequence.size() == 1) {
                sequence.add(new NodeDef("AI_PROMPT", "Gemini Reasoning", "{\"prompt\":\"Analyze incoming payload: {{input}}\"}"));
                stepLabels.add("Gemini AI Analysis");
            }
            sequence.add(new NodeDef("SLACK", "Slack Incident Alert", "{\"channel\":\"#general\",\"message\":\"Automation notification: {{input}}\"}"));
            stepLabels.add("Slack Alert");
        }

        // Build ReactFlow Nodes & Edges
        ObjectNode defObj = objectMapper.createObjectNode();
        ArrayNode nodesArray = defObj.putArray("nodes");
        ArrayNode edgesArray = defObj.putArray("edges");

        int startX = 100;
        int spacingX = 260;
        int posY = 140;

        for (int i = 0; i < sequence.size(); i++) {
            NodeDef nd = sequence.get(i);
            String nodeId = "node-" + (i + 1);

            ObjectNode node = nodesArray.addObject();
            node.put("id", nodeId);
            node.put("type", "automation");

            ObjectNode pos = node.putObject("position");
            pos.put("x", startX + (i * spacingX));
            pos.put("y", posY);

            ObjectNode data = node.putObject("data");
            data.put("label", nd.label);
            data.put("type", nd.type);
            data.put("config", nd.config);

            if (i > 0) {
                String prevId = "node-" + i;
                ObjectNode edge = edgesArray.addObject();
                edge.put("id", "e-" + prevId + "-" + nodeId);
                edge.put("source", prevId);
                edge.put("target", nodeId);
                edge.put("animated", true);
            }
        }

        String title = buildWorkflowTitle(prompt, sequence);
        String description = "Automated pipeline configured from prompt: \"" + prompt + "\"";

        try {
            String definitionJson = objectMapper.writeValueAsString(defObj);
            return new WorkflowAiGenerateResponse(
                    title,
                    description,
                    definitionJson,
                    stepLabels,
                    sequence.size(),
                    sequence.size() - 1
            );
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to assemble generated workflow definition", ex);
        }
    }

    private String buildWorkflowTitle(String prompt, List<NodeDef> sequence) {
        if (prompt.length() <= 35) {
            String cap = Character.toUpperCase(prompt.charAt(0)) + prompt.substring(1);
            return cap.endsWith(".") ? cap.substring(0, cap.length() - 1) : cap;
        }
        if (!sequence.isEmpty()) {
            return sequence.get(0).label + " to " + sequence.get(sequence.size() - 1).label;
        }
        return "Custom Automated Flow";
    }

    private record NodeDef(String type, String label, String config) {}
}
