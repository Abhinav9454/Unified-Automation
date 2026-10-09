package com.unified.automation.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.unified.automation.dto.request.WebhookTransformPreviewRequest;
import com.unified.automation.dto.request.WorkflowCreateRequest;
import com.unified.automation.dto.response.ExecutionResult;
import com.unified.automation.dto.response.WebhookTransformPreviewResponse;
import com.unified.automation.dto.response.WorkflowBatchExportBundle;
import com.unified.automation.dto.response.WorkflowExportBlueprint;
import com.unified.automation.dto.response.WorkflowResponse;
import com.unified.automation.dto.response.WorkflowVersionResponse;
import com.unified.automation.dto.response.WorkflowWebhookResponse;
import com.unified.automation.entity.Task;
import com.unified.automation.entity.TaskType;
import com.unified.automation.entity.User;
import com.unified.automation.entity.Workflow;
import com.unified.automation.entity.WorkflowStatus;
import com.unified.automation.entity.WorkflowVersion;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.repository.TaskRepository;
import com.unified.automation.repository.UserRepository;
import com.unified.automation.repository.WorkflowRepository;
import com.unified.automation.repository.WorkflowVersionRepository;
import com.unified.automation.scheduler.WorkflowScheduler;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;


import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Queue;

@Service
@Transactional
public class WorkflowService {

    private final WorkflowRepository workflowRepository;
    private final UserRepository userRepository;
    private final TaskExecutionService taskExecutionService;
    private final TaskRepository taskRepository;
    private final ObjectMapper objectMapper;
    private final AuditLogService auditLogService;
    private final WorkflowVersionRepository workflowVersionRepository;
    private final WorkflowWebhookService workflowWebhookService;
    private final WorkflowScheduler workflowScheduler;

    public WorkflowService(WorkflowRepository workflowRepository,
                           UserRepository userRepository,
                           TaskExecutionService taskExecutionService,
                           TaskRepository taskRepository,
                           ObjectMapper objectMapper,
                           AuditLogService auditLogService,
                           WorkflowVersionRepository workflowVersionRepository,
                           WorkflowWebhookService workflowWebhookService,
                           WorkflowScheduler workflowScheduler) {
        this.workflowRepository = workflowRepository;
        this.userRepository = userRepository;
        this.taskExecutionService = taskExecutionService;
        this.taskRepository = taskRepository;
        this.objectMapper = objectMapper;
        this.auditLogService = auditLogService;
        this.workflowVersionRepository = workflowVersionRepository;
        this.workflowWebhookService = workflowWebhookService;
        this.workflowScheduler = workflowScheduler;
    }

    public List<WorkflowResponse> getAllWorkflows(String username) {
        User user = findUser(username);
        if (hasRole(user, "ROLE_ADMIN")) {
            return workflowRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toResponse).toList();
        }
        return workflowRepository.findByOrganizationIdOrderByCreatedAtDesc(user.getOrganization().getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public WorkflowResponse getWorkflowById(Long id, String username) {
        return toResponse(ensureVisible(findWorkflow(id), findUser(username)));
    }

    public WorkflowResponse createWorkflow(WorkflowCreateRequest request, String username) {
        User createdBy = findUser(username);
        Workflow workflow = new Workflow();
        applyRequest(workflow, request);
        workflow.setOrganization(createdBy.getOrganization());
        workflow.setCreatedBy(createdBy);
        Workflow saved = workflowRepository.save(workflow);
        syncDesignerTasks(saved);
        syncAutomationHooks(saved);
        createVersion(saved, createdBy);
        auditLogService.record(createdBy, "WORKFLOW_CREATED", "Workflow", saved.getId().toString(), metadata(saved));
        return toResponse(saved);
    }

    public WorkflowResponse updateWorkflow(Long id, WorkflowCreateRequest request, String username) {
        Workflow workflow = ensureVisible(findWorkflow(id), findUser(username));
        applyRequest(workflow, request);
        User actor = findUser(username);
        Workflow saved = workflowRepository.save(workflow);
        syncDesignerTasks(saved);
        syncAutomationHooks(saved);
        createVersion(saved, actor);
        auditLogService.record(actor, "WORKFLOW_UPDATED", "Workflow", saved.getId().toString(), metadata(saved));
        return toResponse(saved);
    }

    public WorkflowResponse duplicateWorkflow(Long id, String username) {
        User createdBy = findUser(username);
        Workflow source = ensureVisible(findWorkflow(id), createdBy);
        Workflow copy = new Workflow();
        copy.setName(source.getName() + " Copy");
        copy.setDescription(source.getDescription());
        copy.setDefinition(source.getDefinition());
        copy.setStatus(WorkflowStatus.DRAFT);
        copy.setOrganization(createdBy.getOrganization());
        copy.setCreatedBy(createdBy);
        Workflow saved = workflowRepository.save(copy);
        syncDesignerTasks(saved);
        syncAutomationHooks(saved);
        createVersion(saved, createdBy);
        auditLogService.record(createdBy, "WORKFLOW_DUPLICATED", "Workflow", saved.getId().toString(), metadata(saved));
        return toResponse(saved);
    }

    public WorkflowResponse updateWorkflowStatus(Long id, WorkflowStatus status, String username) {
        User actor = findUser(username);
        Workflow workflow = ensureVisible(findWorkflow(id), actor);
        workflow.setStatus(status);
        Workflow saved = workflowRepository.save(workflow);
        syncAutomationHooks(saved);
        auditLogService.record(actor, "WORKFLOW_STATUS_UPDATED", "Workflow", saved.getId().toString(), metadata(saved));
        return toResponse(saved);
    }

    public void deleteWorkflow(Long id, String username) {
        User actor = findUser(username);
        Workflow workflow = ensureVisible(findWorkflow(id), actor);
        auditLogService.record(actor, "WORKFLOW_DELETED", "Workflow", workflow.getId().toString(), metadata(workflow));
        workflowRepository.delete(workflow);
    }

    public WorkflowExportBlueprint exportWorkflow(Long id, String username) {
        User user = findUser(username);
        Workflow workflow = ensureVisible(findWorkflow(id), user);
        return toBlueprint(workflow);
    }

    public WorkflowBatchExportBundle exportWorkflows(List<Long> ids, String username) {
        User user = findUser(username);
        List<WorkflowExportBlueprint> list = new ArrayList<>();
        if (ids != null) {
            for (Long id : ids) {
                try {
                    Workflow workflow = ensureVisible(findWorkflow(id), user);
                    list.add(toBlueprint(workflow));
                } catch (Exception ignored) {
                    // Skip inaccessible or missing IDs
                }
            }
        }
        return new WorkflowBatchExportBundle(
                "1.0",
                OffsetDateTime.now(ZoneOffset.UTC).toString(),
                "Unified Automation",
                list.size(),
                list
        );
    }

    private WorkflowExportBlueprint toBlueprint(Workflow workflow) {
        Object defObj = Map.of("nodes", List.of(), "edges", List.of());
        int nodeCount = 0;
        int edgeCount = 0;
        List<String> stepNames = new ArrayList<>();

        if (workflow.getDefinition() != null && !workflow.getDefinition().isBlank()) {
            try {
                JsonNode root = objectMapper.readTree(workflow.getDefinition());
                defObj = root;
                JsonNode nodes = root.path("nodes");
                if (nodes.isArray()) {
                    nodeCount = nodes.size();
                    for (JsonNode n : nodes) {
                        String label = n.path("data").path("label").asText(n.path("id").asText());
                        stepNames.add(label);
                    }
                }
                JsonNode edges = root.path("edges");
                if (edges.isArray()) {
                    edgeCount = edges.size();
                }
            } catch (Exception ignored) {}
        }

        return new WorkflowExportBlueprint(
                "1.0",
                OffsetDateTime.now(ZoneOffset.UTC).toString(),
                "Unified Automation",
                workflow.getName(),
                workflow.getDescription(),
                workflow.getStatus() != null ? workflow.getStatus().name() : "DRAFT",
                defObj,
                nodeCount,
                edgeCount,
                stepNames
        );
    }

    public List<WorkflowResponse> importWorkflowBundle(String rawJson, String username) {
        User user = findUser(username);
        List<WorkflowResponse> created = new ArrayList<>();

        try {
            JsonNode root = objectMapper.readTree(rawJson);
            List<JsonNode> workflowNodes = new ArrayList<>();

            if (root.isArray()) {
                root.forEach(workflowNodes::add);
            } else if (root.has("workflows") && root.path("workflows").isArray()) {
                root.path("workflows").forEach(workflowNodes::add);
            } else {
                workflowNodes.add(root);
            }

            for (JsonNode item : workflowNodes) {
                String name = item.path("name").asText("Imported Workflow");
                String desc = item.path("description").asText("Imported automation model");

                String defStr = "{}";
                if (item.has("definition")) {
                    JsonNode defNode = item.get("definition");
                    if (defNode.isTextual()) {
                        defStr = defNode.asText();
                    } else {
                        defStr = objectMapper.writeValueAsString(defNode);
                    }
                }

                WorkflowCreateRequest req = new WorkflowCreateRequest();
                req.setName(name);
                req.setDescription(desc);
                req.setDefinition(defStr);
                req.setStatus(WorkflowStatus.DRAFT);

                WorkflowResponse resp = createWorkflow(req, username);
                created.add(resp);
            }
        } catch (Exception ex) {
            throw new IllegalArgumentException("Invalid workflow blueprint JSON: " + ex.getMessage(), ex);
        }

        return created;
    }


    public ExecutionResult executeWorkflow(Long id, String username) {
        return executeWorkflow(id, null, username);
    }

    public ExecutionResult executeWorkflow(Long id, String inputPayload, String username) {
        User actor = findUser(username);
        Workflow workflow = ensureVisible(findWorkflow(id), actor);
        ExecutionResult result = (inputPayload != null && !inputPayload.isBlank())
                ? taskExecutionService.executeWorkflow(workflow, inputPayload)
                : taskExecutionService.executeWorkflow(workflow);
        auditLogService.record(actor, "WORKFLOW_EXECUTED", "Workflow", workflow.getId().toString(), metadata(workflow));
        return result;
    }

    public ExecutionResult retryFailedExecution(Long workflowId, Long executionLogId, String customPayload, String username) {
        User actor = findUser(username);
        ExecutionResult result = taskExecutionService.retryFailedExecution(workflowId, executionLogId, customPayload, username);
        auditLogService.record(actor, "WORKFLOW_DLQ_RETRIED", "Workflow", workflowId.toString(), "{\"executionLogId\":" + executionLogId + "}");
        return result;
    }

    public List<WorkflowVersionResponse> getVersions(Long id, String username) {
        ensureVisible(findWorkflow(id), findUser(username));
        return workflowVersionRepository.findByWorkflowIdOrderByVersionNumberDesc(id)
                .stream()
                .map(this::toVersionResponse)
                .toList();
    }

    public WorkflowResponse restoreVersion(Long id, Integer versionNumber, String username) {
        User actor = findUser(username);
        Workflow workflow = ensureVisible(findWorkflow(id), actor);
        WorkflowVersion version = workflowVersionRepository.findByWorkflowIdAndVersionNumber(id, versionNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Workflow version not found: v" + versionNumber));
        workflow.setName(version.getName());
        workflow.setDescription(version.getDescription());
        workflow.setDefinition(version.getDefinition());
        Workflow saved = workflowRepository.save(workflow);
        syncDesignerTasks(saved);
        syncAutomationHooks(saved);
        createVersion(saved, actor);
        auditLogService.record(actor, "WORKFLOW_VERSION_RESTORED", "Workflow", saved.getId().toString(), metadata(saved));
        return toResponse(saved);
    }

    public WorkflowWebhookResponse getWebhook(Long id, String username) {
        return workflowWebhookService.getOrCreateWebhook(id, username);
    }

    public Map<String, Object> simulateWebhook(Long workflowId, Map<String, Object> requestBody, String username) {
        String payloadJson = "{}";
        boolean bypassSignature = false;
        String customSignature = null;
        String customTimestamp = null;

        if (requestBody != null) {
            if (requestBody.containsKey("payload")) {
                Object p = requestBody.get("payload");
                if (p instanceof String s) {
                    payloadJson = s;
                } else {
                    try {
                        payloadJson = objectMapper.writeValueAsString(p);
                    } catch (Exception ignored) {
                    }
                }
            } else if (requestBody.containsKey("inputPayload")) {
                payloadJson = String.valueOf(requestBody.get("inputPayload"));
            }

            if (requestBody.containsKey("bypassSignature") && Boolean.TRUE.equals(requestBody.get("bypassSignature"))) {
                bypassSignature = true;
            }
            if (requestBody.containsKey("signature") && requestBody.get("signature") != null) {
                customSignature = String.valueOf(requestBody.get("signature"));
            }
            if (requestBody.containsKey("timestamp") && requestBody.get("timestamp") != null) {
                customTimestamp = String.valueOf(requestBody.get("timestamp"));
            }
        }

        return workflowWebhookService.simulateWebhook(workflowId, username, payloadJson, bypassSignature, customSignature, customTimestamp);
    }

    public WebhookTransformPreviewResponse previewWebhookTransform(WebhookTransformPreviewRequest request) {
        Map<String, Object> transformed = new LinkedHashMap<>();
        List<String> warnings = new ArrayList<>();
        int fieldsMapped = 0;

        if (request == null || request.samplePayload() == null || request.samplePayload().isBlank()) {
            return new WebhookTransformPreviewResponse(transformed, 0, List.of("Sample payload is empty"));
        }

        try {
            JsonNode root = objectMapper.readTree(request.samplePayload());
            JsonNode scope = root;

            if (request.extractPath() != null && !request.extractPath().isBlank()) {
                JsonNode extracted = resolveNodePath(root, request.extractPath());
                if (extracted != null && !extracted.isMissingNode()) {
                    scope = extracted;
                }
            }

            if (request.fieldMappings() != null && !request.fieldMappings().isEmpty()) {
                for (WebhookTransformPreviewRequest.FieldMappingRule rule : request.fieldMappings()) {
                    String target = rule.targetField();
                    String source = rule.sourcePath();
                    String def = rule.defaultValue();

                    if (target != null && !target.isBlank()) {
                        JsonNode val = resolveNodePath(scope, source);
                        if (val == null || val.isMissingNode() || val.isNull()) {
                            if (def != null && !def.isBlank()) {
                                transformed.put(target, def);
                                fieldsMapped++;
                            } else {
                                transformed.put(target, null);
                                warnings.add("Path '" + source + "' not found; assigned null");
                            }
                        } else {
                            transformed.put(target, objectMapper.convertValue(val, Object.class));
                            fieldsMapped++;
                        }
                    }
                }
            } else if (request.mappings() != null && !request.mappings().isEmpty()) {
                for (Map.Entry<String, String> entry : request.mappings().entrySet()) {
                    String target = entry.getKey();
                    String source = entry.getValue();
                    JsonNode val = resolveNodePath(scope, source);
                    if (val == null || val.isMissingNode() || val.isNull()) {
                        transformed.put(target, null);
                        warnings.add("Path '" + source + "' not found; assigned null");
                    } else {
                        transformed.put(target, objectMapper.convertValue(val, Object.class));
                        fieldsMapped++;
                    }
                }
            } else if (scope.isObject()) {
                scope.fields().forEachRemaining(e -> transformed.put(e.getKey(), objectMapper.convertValue(e.getValue(), Object.class)));
                fieldsMapped = scope.size();
            }

            return new WebhookTransformPreviewResponse(transformed, fieldsMapped, warnings);
        } catch (Exception ex) {
            return new WebhookTransformPreviewResponse(transformed, 0, List.of("Invalid JSON payload: " + ex.getMessage()));
        }
    }

    private JsonNode resolveNodePath(JsonNode root, String path) {
        if (root == null || path == null || path.isBlank()) {
            return root;
        }
        String cleanPath = path.trim();
        if (cleanPath.startsWith("$.")) {
            cleanPath = cleanPath.substring(2);
        } else if (cleanPath.startsWith("$")) {
            cleanPath = cleanPath.substring(1);
        }
        if (cleanPath.startsWith(".")) {
            cleanPath = cleanPath.substring(1);
        }
        if (cleanPath.isBlank()) {
            return root;
        }

        JsonNode current = root;
        String normalized = cleanPath.replaceAll("\\[(\\d+)\\]", ".$1");
        for (String segment : normalized.split("\\.")) {
            if (segment.isBlank()) {
                continue;
            }
            if (current == null || current.isMissingNode() || current.isNull()) {
                return null;
            }
            if (current.isArray()) {
                try {
                    current = current.path(Integer.parseInt(segment));
                } catch (NumberFormatException exception) {
                    return null;
                }
            } else {
                current = current.path(segment);
            }
        }
        return current;
    }

    private Workflow findWorkflow(Long id) {
        return workflowRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Workflow not found: " + id));
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private Workflow ensureVisible(Workflow workflow, User user) {
        if (hasRole(user, "ROLE_ADMIN")
                || workflow.getOrganization().getId().equals(user.getOrganization().getId())) {
            return workflow;
        }
        throw new ResourceNotFoundException("Workflow not found: " + workflow.getId());
    }

    private boolean hasRole(User user, String roleName) {
        return user.getRoles().stream().anyMatch(role -> role.getName().equals(roleName));
    }

    private void applyRequest(Workflow workflow, WorkflowCreateRequest request) {
        workflow.setName(request.getName());
        workflow.setDescription(request.getDescription());
        workflow.setDefinition(request.getDefinition());
        workflow.setStatus(request.getStatus() != null ? request.getStatus() : WorkflowStatus.DRAFT);
    }

    private void syncDesignerTasks(Workflow workflow) {
        if (workflow.getDefinition() == null || workflow.getDefinition().isBlank()) {
            return;
        }

        try {
            JsonNode root = objectMapper.readTree(workflow.getDefinition());
            JsonNode nodes = root.path("nodes");
            if (!nodes.isArray()) {
                return;
            }

            JsonNode edges = root.path("edges");
            Map<String, JsonNode> validNodes = new LinkedHashMap<>();
            for (JsonNode node : nodes) {
                String nodeId = node.path("id").asText("");
                JsonNode data = node.path("data");
                String label = data.path("label").asText("");
                String typeValue = data.path("type").asText("");
                if (typeValue.isBlank() || "start".equalsIgnoreCase(nodeId) || "start".equalsIgnoreCase(label)) {
                    continue;
                }
                validNodes.put(nodeId, node);
            }

            // Build DAG adjacency and in-degree maps based on connection edges
            Map<String, List<String>> adjacency = new LinkedHashMap<>();
            Map<String, Integer> inDegree = new LinkedHashMap<>();
            for (String nodeId : validNodes.keySet()) {
                adjacency.put(nodeId, new ArrayList<>());
                inDegree.put(nodeId, 0);
            }

            if (edges.isArray()) {
                for (JsonNode edge : edges) {
                    String source = edge.path("source").asText("");
                    String target = edge.path("target").asText("");
                    if (validNodes.containsKey(source) && validNodes.containsKey(target)) {
                        adjacency.get(source).add(target);
                        inDegree.put(target, inDegree.get(target) + 1);
                    }
                }
            }

            // Kahn's algorithm for topological sorting
            Queue<String> queue = new ArrayDeque<>();
            for (Map.Entry<String, Integer> entry : inDegree.entrySet()) {
                if (entry.getValue() == 0) {
                    queue.add(entry.getKey());
                }
            }

            List<String> sortedNodeIds = new ArrayList<>();
            while (!queue.isEmpty()) {
                String current = queue.poll();
                sortedNodeIds.add(current);
                for (String neighbor : adjacency.getOrDefault(current, List.of())) {
                    inDegree.put(neighbor, inDegree.get(neighbor) - 1);
                    if (inDegree.get(neighbor) == 0) {
                        queue.add(neighbor);
                    }
                }
            }

            // Append any disconnected nodes or nodes in cycles
            for (String nodeId : validNodes.keySet()) {
                if (!sortedNodeIds.contains(nodeId)) {
                    sortedNodeIds.add(nodeId);
                }
            }

            List<Task> syncedTasks = new ArrayList<>();
            int order = 0;
            for (String nodeId : sortedNodeIds) {
                JsonNode node = validNodes.get(nodeId);
                JsonNode data = node.path("data");
                String label = data.path("label").asText("");
                String typeValue = data.path("type").asText("");

                com.fasterxml.jackson.databind.node.ObjectNode configNode = data.isObject()
                        ? ((com.fasterxml.jackson.databind.node.ObjectNode) data).deepCopy()
                        : objectMapper.createObjectNode();
                configNode.put("nodeId", nodeId);

                Task task = new Task();
                task.setWorkflow(workflow);
                task.setName(label.isBlank() ? typeValue + " Tool" : label);
                task.setType(resolveTaskType(typeValue));
                task.setConfig(objectMapper.writeValueAsString(configNode));
                task.setOrderIndex(order++);
                task.setRetryCount(Math.max(0, data.path("retryCount").asInt(0)));
                task.setTimeoutSeconds(300);
                syncedTasks.add(task);
            }

            taskRepository.deleteByWorkflowId(workflow.getId());
            if (!syncedTasks.isEmpty()) {
                taskRepository.saveAll(syncedTasks);
            }
        } catch (Exception exception) {
            throw new IllegalArgumentException("Workflow designer model is not valid JSON", exception);
        }
    }

    private void syncAutomationHooks(Workflow workflow) {
        if (definitionHasNodeType(workflow, "WEBHOOK")) {
            workflowWebhookService.ensureWebhook(workflow);
        }
        workflowScheduler.syncWorkflow(workflow);
    }

    private boolean definitionHasNodeType(Workflow workflow, String type) {
        if (workflow.getDefinition() == null || workflow.getDefinition().isBlank()) {
            return false;
        }
        try {
            JsonNode nodes = objectMapper.readTree(workflow.getDefinition()).path("nodes");
            if (!nodes.isArray()) {
                return false;
            }
            for (JsonNode node : nodes) {
                if (type.equalsIgnoreCase(node.path("data").path("type").asText())) {
                    return true;
                }
            }
            return false;
        } catch (Exception exception) {
            return false;
        }
    }

    private void createVersion(Workflow workflow, User actor) {
        int nextVersion = workflowVersionRepository.findTopByWorkflowIdOrderByVersionNumberDesc(workflow.getId())
                .map(version -> version.getVersionNumber() + 1)
                .orElse(1);
        WorkflowVersion version = new WorkflowVersion();
        version.setWorkflow(workflow);
        version.setVersionNumber(nextVersion);
        version.setName(workflow.getName());
        version.setDescription(workflow.getDescription());
        version.setDefinition(workflow.getDefinition());
        version.setCreatedBy(actor);
        workflowVersionRepository.save(version);
    }

    private TaskType resolveTaskType(String value) {
        try {
            return TaskType.valueOf(value.toUpperCase());
        } catch (Exception exception) {
            return TaskType.CUSTOM_TOOL;
        }
    }

    private String metadata(Workflow workflow) {
        return """
                {"name":"%s","status":"%s"}
                """.formatted(workflow.getName().replace("\"", "\\\""), workflow.getStatus()).trim();
    }

    private WorkflowVersionResponse toVersionResponse(WorkflowVersion version) {
        return new WorkflowVersionResponse(
                version.getId(),
                version.getWorkflow().getId(),
                version.getVersionNumber(),
                version.getName(),
                version.getDescription(),
                version.getDefinition(),
                version.getCreatedBy() != null ? version.getCreatedBy().getUsername() : null,
                version.getCreatedAt()
        );
    }

    private WorkflowResponse toResponse(Workflow workflow) {
        return new WorkflowResponse(
                workflow.getId(),
                workflow.getName(),
                workflow.getDescription(),
                workflow.getDefinition(),
                workflow.getStatus(),
                workflow.getCreatedBy() != null ? workflow.getCreatedBy().getId() : null,
                workflow.getCreatedBy() != null ? workflow.getCreatedBy().getUsername() : null,
                workflow.getCreatedAt(),
                workflow.getUpdatedAt()
        );
    }
}
