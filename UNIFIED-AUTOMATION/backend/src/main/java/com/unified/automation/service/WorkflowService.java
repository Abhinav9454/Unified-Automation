package com.unified.automation.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.unified.automation.dto.request.WorkflowCreateRequest;
import com.unified.automation.dto.response.ExecutionResult;
import com.unified.automation.dto.response.WorkflowVersionResponse;
import com.unified.automation.dto.response.WorkflowWebhookResponse;
import com.unified.automation.dto.response.WorkflowResponse;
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

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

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
        if (hasRole(user, "ROLE_SUPER_ADMIN")) {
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

    private Workflow findWorkflow(Long id) {
        return workflowRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Workflow not found: " + id));
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private Workflow ensureVisible(Workflow workflow, User user) {
        if (hasRole(user, "ROLE_SUPER_ADMIN")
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

            List<Task> syncedTasks = new ArrayList<>();
            int order = 0;
            for (JsonNode node : nodes) {
                String nodeId = node.path("id").asText("");
                JsonNode data = node.path("data");
                String label = data.path("label").asText("");
                String typeValue = data.path("type").asText("");
                if (typeValue.isBlank() || "start".equalsIgnoreCase(nodeId) || "start".equalsIgnoreCase(label)) {
                    continue;
                }

                Task task = new Task();
                task.setWorkflow(workflow);
                task.setName(label.isBlank() ? typeValue + " Tool" : label);
                task.setType(resolveTaskType(typeValue));
                task.setConfig(objectMapper.writeValueAsString(data));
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
            throw new IllegalArgumentException("Workflow designer model is not valid JSON");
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
