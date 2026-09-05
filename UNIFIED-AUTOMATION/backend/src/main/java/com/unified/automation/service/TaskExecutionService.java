package com.unified.automation.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.MissingNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.unified.automation.dto.request.TaskCreateRequest;
import com.unified.automation.dto.response.ExecutionLogResponse;
import com.unified.automation.dto.response.ExecutionResult;
import com.unified.automation.dto.response.TaskResponse;
import com.unified.automation.entity.ExecutionLog;
import com.unified.automation.entity.ExecutionStatus;
import com.unified.automation.entity.Task;
import com.unified.automation.entity.TaskType;
import com.unified.automation.entity.User;
import com.unified.automation.entity.Workflow;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.repository.ExecutionLogRepository;
import com.unified.automation.repository.TaskRepository;
import com.unified.automation.repository.UserRepository;
import com.unified.automation.repository.WorkflowRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class TaskExecutionService {

    private final TaskRepository taskRepository;
    private final WorkflowRepository workflowRepository;
    private final UserRepository userRepository;
    private final ExecutionLogRepository executionLogRepository;
    private final ObjectMapper objectMapper;
    private final CredentialService credentialService;
    private final ExecutionEventPublisher executionEventPublisher;
    private final ApprovalService approvalService;
    private final HttpClient httpClient;

    public TaskExecutionService(TaskRepository taskRepository,
                                WorkflowRepository workflowRepository,
                                UserRepository userRepository,
                                ExecutionLogRepository executionLogRepository,
                                ObjectMapper objectMapper,
                                CredentialService credentialService,
                                ExecutionEventPublisher executionEventPublisher,
                                ApprovalService approvalService,
                                HttpClient httpClient) {
        this.taskRepository = taskRepository;
        this.workflowRepository = workflowRepository;
        this.userRepository = userRepository;
        this.executionLogRepository = executionLogRepository;
        this.objectMapper = objectMapper;
        this.credentialService = credentialService;
        this.executionEventPublisher = executionEventPublisher;
        this.approvalService = approvalService;
        this.httpClient = httpClient;
    }

    public List<TaskResponse> getTasksForWorkflow(Long workflowId, String username) {
        ensureWorkflowVisible(workflowId, username);
        return taskRepository.findByWorkflowIdOrderByOrderIndexAsc(workflowId).stream().map(this::toTaskResponse).toList();
    }

    public TaskResponse getTaskById(Long id, String username) {
        return toTaskResponse(ensureTaskVisible(findTask(id), username));
    }

    public TaskResponse createTask(TaskCreateRequest request, String username) {
        Task task = new Task();
        applyRequest(task, request, username);
        return toTaskResponse(taskRepository.save(task));
    }

    public TaskResponse updateTask(Long id, TaskCreateRequest request, String username) {
        Task task = ensureTaskVisible(findTask(id), username);
        applyRequest(task, request, username);
        return toTaskResponse(taskRepository.save(task));
    }

    public void deleteTask(Long id, String username) {
        taskRepository.delete(ensureTaskVisible(findTask(id), username));
    }

    public List<ExecutionLogResponse> getExecutionLogs(Long workflowId, String username) {
        User user = findUser(username);
        ensureWorkflowVisible(workflowId, username);
        if (hasRole(user, "ROLE_SUPER_ADMIN")) {
            return executionLogRepository.findByWorkflowIdOrderByStartedAtDesc(workflowId).stream()
                    .map(this::toExecutionLogResponse)
                    .toList();
        }
        return executionLogRepository.findByWorkflowIdAndWorkflowOrganizationIdOrderByStartedAtDesc(workflowId, user.getOrganization().getId()).stream()
                .map(this::toExecutionLogResponse)
                .toList();
    }

    public ExecutionResult executeWorkflow(Workflow workflow) {
        return executeWorkflow(workflow, workflow.getDefinition());
    }

    public ExecutionResult executeWorkflow(Workflow workflow, String inputPayload) {
        LocalDateTime startedAt = LocalDateTime.now();
        ExecutionLog workflowLog = new ExecutionLog();
        workflowLog.setWorkflow(workflow);
        workflowLog.setStatus(ExecutionStatus.RUNNING);
        workflowLog.setInputData(inputPayload);
        workflowLog.setStartedAt(startedAt);
        workflowLog = executionLogRepository.save(workflowLog);

        List<Task> tasks = taskRepository.findByWorkflowIdOrderByOrderIndexAsc(workflow.getId());

        try {
            trackUsage(workflow);
            // Tasks execute sequentially to preserve workflow ordering and deterministic logs.
            for (Task task : tasks) {
                executeTask(workflow, task, inputPayload);
            }

            LocalDateTime completedAt = LocalDateTime.now();
            workflowLog.setStatus(ExecutionStatus.SUCCESS);
            workflowLog.setCompletedAt(completedAt);
            workflowLog.setOutputData("{\"message\":\"Workflow executed successfully\"}");
            workflowLog.setExecutionTimeMs(Duration.between(startedAt, completedAt).toMillis());
            executionLogRepository.save(workflowLog);

            return new ExecutionResult(
                    workflow.getId(),
                    workflowLog.getId(),
                    ExecutionStatus.SUCCESS,
                    "Workflow executed successfully",
                    workflowLog.getExecutionTimeMs()
            );
        } catch (Exception exception) {
            LocalDateTime completedAt = LocalDateTime.now();
            boolean paused = exception.getMessage() != null && exception.getMessage().startsWith("Workflow paused for approval");
            workflowLog.setStatus(paused ? ExecutionStatus.PAUSED : ExecutionStatus.FAILED);
            workflowLog.setCompletedAt(completedAt);
            workflowLog.setErrorMessage(exception.getMessage());
            workflowLog.setExecutionTimeMs(Duration.between(startedAt, completedAt).toMillis());
            executionLogRepository.save(workflowLog);

            return new ExecutionResult(
                    workflow.getId(),
                    workflowLog.getId(),
                    paused ? ExecutionStatus.PAUSED : ExecutionStatus.FAILED,
                    exception.getMessage() != null ? exception.getMessage() : "Workflow execution failed",
                    workflowLog.getExecutionTimeMs()
            );
        }
    }

    private void executeTask(Workflow workflow, Task task, String inputPayload) {
        LocalDateTime startedAt = LocalDateTime.now();
        ExecutionLog taskLog = new ExecutionLog();
        taskLog.setWorkflow(workflow);
        taskLog.setTask(task);
        taskLog.setStatus(ExecutionStatus.RUNNING);
        taskLog.setInputData(task.getConfig());
        taskLog.setStartedAt(startedAt);
        taskLog = executionLogRepository.save(taskLog);
        executionEventPublisher.publish(workflow, task, ExecutionStatus.RUNNING, "Task started");

        JsonNode config = parseTaskConfig(workflow, task);
        int maxAttempts = Math.max(1, task.getRetryCount() + 1);
        long backoffMs = Math.max(0, config.path("retryBackoffSeconds").asLong(0)) * 1000;
        Exception lastException = null;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                validateTaskConfig(task, config);
                pauseForApprovalIfNeeded(workflow, task, taskLog, config);
                simulateTransientFailure(task, config, attempt);
                String output = executeTaskAction(workflow, task, config, inputPayload, attempt, maxAttempts);

                LocalDateTime completedAt = LocalDateTime.now();
                taskLog.setStatus(ExecutionStatus.SUCCESS);
                taskLog.setCompletedAt(completedAt);
                taskLog.setOutputData(output);
                taskLog.setExecutionTimeMs(Duration.between(startedAt, completedAt).toMillis());
                executionLogRepository.save(taskLog);
                executionEventPublisher.publish(workflow, task, ExecutionStatus.SUCCESS, "Task completed");
                return;
            } catch (Exception exception) {
                lastException = exception;
                if (attempt < maxAttempts) {
                    sleepBeforeRetry(backoffMs, attempt);
                }
            }
        }

        try {
            throw lastException != null ? lastException : new IllegalStateException("Task execution failed");
        } catch (Exception exception) {
            LocalDateTime completedAt = LocalDateTime.now();
            taskLog.setStatus(ExecutionStatus.FAILED);
            taskLog.setCompletedAt(completedAt);
            taskLog.setErrorMessage("Failed after " + maxAttempts + " attempt(s): " + exception.getMessage());
            taskLog.setExecutionTimeMs(Duration.between(startedAt, completedAt).toMillis());
            executionLogRepository.save(taskLog);
            executionEventPublisher.publish(workflow, task, ExecutionStatus.FAILED, exception.getMessage());
            if (exception instanceof RuntimeException runtimeException) {
                throw runtimeException;
            }
            throw new IllegalStateException(exception.getMessage(), exception);
        }
    }

    private JsonNode parseTaskConfig(Workflow workflow, Task task) {
        String rawConfig = task.getConfig();
        if (rawConfig == null || rawConfig.isBlank()) {
            return objectMapper.createObjectNode();
        }
        rawConfig = credentialService.resolveSecretReferences(rawConfig, workflow.getOrganization().getId());
        try {
            JsonNode root = objectMapper.readTree(rawConfig);
            if (root.hasNonNull("config") && root.path("config").isTextual()) {
                String nestedConfig = root.path("config").asText();
                if (!nestedConfig.isBlank()) {
                    return objectMapper.readTree(nestedConfig);
                }
            }
            return root;
        } catch (Exception exception) {
            throw new IllegalArgumentException("Task config is not valid JSON for task: " + task.getName());
        }
    }

    private void pauseForApprovalIfNeeded(Workflow workflow, Task task, ExecutionLog taskLog, JsonNode config) {
        if (task.getType() != TaskType.APPROVAL) {
            return;
        }
        taskLog.setStatus(ExecutionStatus.PAUSED);
        taskLog.setOutputData("""
                {"message":"Workflow paused for approval","approver":"%s"}
                """.formatted(config.path("approver").asText("manager")).trim());
        executionLogRepository.save(taskLog);
        approvalService.createApprovalRequest(workflow, task, taskLog, config.path("approverEmail").asText(null));
        executionEventPublisher.publish(workflow, task, ExecutionStatus.PAUSED, "Waiting for human approval");
        throw new IllegalStateException("Workflow paused for approval at task: " + task.getName());
    }

    private void sleepBeforeRetry(long backoffMs, int attempt) {
        if (backoffMs <= 0) {
            return;
        }
        try {
            Thread.sleep(backoffMs * (long) Math.pow(2, Math.max(0, attempt - 1)));
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Retry backoff interrupted", exception);
        }
    }

    private void validateTaskConfig(Task task, JsonNode config) {
        switch (task.getType()) {
            case HTTP -> requireAny(config, task, "url", "endpoint");
            case EMAIL -> requireAny(config, task, "to", "template");
            case DATABASE -> requireAny(config, task, "operation", "table");
            case CONDITION -> requireAny(config, task, "path", "equals");
            case LOOP -> requireAny(config, task, "itemsPath", "arrayPath");
            case CRON_TRIGGER -> requireAny(config, task, "cronExpression", "cron");
            case SUB_WORKFLOW -> requireAny(config, task, "workflowId");
            case DELAY -> requireAny(config, task, "durationSeconds", "duration");
            default -> {
                // Other task types accept free-form config and produce structured execution output.
            }
        }
    }

    private void requireAny(JsonNode config, Task task, String... fields) {
        for (String field : fields) {
            if (config.hasNonNull(field) && !config.path(field).asText("").isBlank()) {
                return;
            }
        }
        throw new IllegalArgumentException("Missing required config for " + task.getType() + " task: " + String.join(" or ", fields));
    }

    private void simulateTransientFailure(Task task, JsonNode config, int attempt) {
        int failUntilAttempt = config.path("failUntilAttempt").asInt(0);
        if (failUntilAttempt > 0 && attempt <= failUntilAttempt) {
            throw new IllegalStateException("Simulated transient failure for " + task.getName() + " on attempt " + attempt);
        }
    }

    private String executeTaskAction(Workflow workflow, Task task, JsonNode config, String inputPayload, int attempt, int maxAttempts) {
        return switch (task.getType()) {
            case HTTP -> executeHttpTask(task, config, attempt, maxAttempts);
            case DELAY -> executeDelayTask(task, config, attempt, maxAttempts);
            case CONDITION -> executeConditionTask(task, config, inputPayload, attempt, maxAttempts);
            case LOOP -> executeLoopTask(task, config, inputPayload, attempt, maxAttempts);
            case TRANSFORM -> executeTransformTask(task, config, inputPayload, attempt, maxAttempts);
            case EMAIL -> buildDryRunOutput(task, "Email prepared", config, attempt, maxAttempts, "to", "subject", "template");
            case DATABASE -> buildDryRunOutput(task, "Database operation prepared", config, attempt, maxAttempts, "operation", "table");
            case NOTIFICATION -> buildDryRunOutput(task, "Notification prepared", config, attempt, maxAttempts, "channel", "message");
            case SCRIPT -> buildDryRunOutput(task, "Script validated", config, attempt, maxAttempts, "language", "script");
            case SUB_WORKFLOW -> buildSubWorkflowOutput(task, config, attempt, maxAttempts);
            case WEBHOOK, CRON_TRIGGER -> buildTriggerOutput(task, config, attempt, maxAttempts);
            case APPROVAL -> buildTaskOutput(task, config, attempt, maxAttempts);
            case CUSTOM_TOOL -> buildDryRunOutput(task, "Custom tool payload prepared", config, attempt, maxAttempts, "toolType", "defaultConfig");
        };
    }

    private String executeHttpTask(Task task, JsonNode config, int attempt, int maxAttempts) {
        String url = firstText(config, "url", "endpoint");
        String method = config.path("method").asText("GET").trim().toUpperCase();
        String body = bodyAsString(config.path("body"));
        int timeoutSeconds = Math.max(1, Math.min(task.getTimeoutSeconds(), config.path("timeoutSeconds").asInt(task.getTimeoutSeconds())));

        try {
            HttpRequest.Builder builder = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(timeoutSeconds));

            applyHeaders(builder, config.path("headers"));
            if (method.equals("GET") || method.equals("DELETE")) {
                builder.method(method, HttpRequest.BodyPublishers.noBody());
            } else {
                builder.method(method, HttpRequest.BodyPublishers.ofString(body == null ? "" : body));
                if (!hasHeader(config.path("headers"), "content-type")) {
                    builder.header("Content-Type", "application/json");
                }
            }

            HttpResponse<String> response = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
            ObjectNode output = baseOutput(task, "HTTP request completed", attempt, maxAttempts);
            output.put("method", method);
            output.put("url", url);
            output.put("statusCode", response.statusCode());
            output.put("success", response.statusCode() >= 200 && response.statusCode() < 400);
            output.put("body", truncate(response.body(), 5000));
            ObjectNode headers = output.putObject("headers");
            response.headers().map().forEach((name, values) -> headers.put(name, String.join(",", values)));
            if (response.statusCode() >= 400) {
                throw new IllegalStateException("HTTP task returned status " + response.statusCode() + ": " + truncate(response.body(), 500));
            }
            return writeJson(output);
        } catch (IllegalStateException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new IllegalStateException("HTTP task failed: " + exception.getMessage(), exception);
        }
    }

    private String executeDelayTask(Task task, JsonNode config, int attempt, int maxAttempts) {
        long durationSeconds = firstLong(config, "durationSeconds", "duration");
        long cappedSeconds = Math.min(Math.max(0, durationSeconds), Math.max(0, task.getTimeoutSeconds()));
        sleepBeforeRetry(cappedSeconds * 1000, 1);
        ObjectNode output = baseOutput(task, "Delay completed", attempt, maxAttempts);
        output.put("requestedSeconds", durationSeconds);
        output.put("waitedSeconds", cappedSeconds);
        return writeJson(output);
    }

    private String executeConditionTask(Task task, JsonNode config, String inputPayload, int attempt, int maxAttempts) {
        JsonNode input = parsePayload(inputPayload);
        String path = firstText(config, "path");
        JsonNode actualNode = readPath(input, path);
        String actual = actualNode == null || actualNode.isMissingNode() || actualNode.isNull() ? "" : actualNode.asText();
        String expected = config.path("equals").asText("");
        boolean matched = actual.equals(expected);

        ObjectNode output = baseOutput(task, matched ? "Condition matched" : "Condition did not match", attempt, maxAttempts);
        output.put("path", path);
        output.put("expected", expected);
        output.put("actual", actual);
        output.put("matched", matched);
        return writeJson(output);
    }

    private String executeLoopTask(Task task, JsonNode config, String inputPayload, int attempt, int maxAttempts) {
        JsonNode input = parsePayload(inputPayload);
        String path = firstText(config, "itemsPath", "arrayPath");
        JsonNode items = readPath(input, path);
        int count = items != null && items.isArray() ? items.size() : 0;

        ObjectNode output = baseOutput(task, "Loop input resolved", attempt, maxAttempts);
        output.put("path", path);
        output.put("itemCount", count);
        if (items != null && items.isArray()) {
            output.set("preview", previewArray((ArrayNode) items, 5));
        }
        return writeJson(output);
    }

    private String executeTransformTask(Task task, JsonNode config, String inputPayload, int attempt, int maxAttempts) {
        JsonNode input = parsePayload(inputPayload);
        ObjectNode output = baseOutput(task, "Transform completed", attempt, maxAttempts);
        JsonNode mappings = config.path("mappings");

        if (mappings.isObject()) {
            ObjectNode transformed = objectMapper.createObjectNode();
            Iterator<Map.Entry<String, JsonNode>> fields = mappings.fields();
            while (fields.hasNext()) {
                Map.Entry<String, JsonNode> field = fields.next();
                JsonNode value = readPath(input, field.getValue().asText(""));
                transformed.set(field.getKey(), value == null || value.isMissingNode() ? objectMapper.nullNode() : value);
            }
            output.set("transformed", transformed);
        } else {
            String path = config.path("path").asText("");
            JsonNode selected = path.isBlank() ? input : readPath(input, path);
            output.set("transformed", selected == null || selected.isMissingNode() ? objectMapper.nullNode() : selected);
        }
        return writeJson(output);
    }

    private String buildDryRunOutput(Task task, String message, JsonNode config, int attempt, int maxAttempts, String... interestingKeys) {
        ObjectNode output = baseOutput(task, message, attempt, maxAttempts);
        ObjectNode details = output.putObject("details");
        for (String key : interestingKeys) {
            if (config.has(key)) {
                details.set(key, redactedValue(config.get(key), key));
            }
        }
        output.put("mode", "prepared");
        return writeJson(output);
    }

    private String buildSubWorkflowOutput(Task task, JsonNode config, int attempt, int maxAttempts) {
        Long workflowId = config.path("workflowId").canConvertToLong() ? config.path("workflowId").asLong() : null;
        if (workflowId != null) {
            ensureWorkflowExists(workflowId);
        }
        ObjectNode output = baseOutput(task, "Sub-workflow reference validated", attempt, maxAttempts);
        if (workflowId != null) {
            output.put("targetWorkflowId", workflowId);
        }
        return writeJson(output);
    }

    private String buildTriggerOutput(Task task, JsonNode config, int attempt, int maxAttempts) {
        ObjectNode output = baseOutput(task, "Trigger node acknowledged", attempt, maxAttempts);
        if (config.hasNonNull("cronExpression")) {
            output.put("cronExpression", config.path("cronExpression").asText());
        }
        if (config.hasNonNull("cron")) {
            output.put("cronExpression", config.path("cron").asText());
        }
        return writeJson(output);
    }

    private void trackUsage(Workflow workflow) {
        if (workflow.getOrganization() == null) {
            return;
        }
        int used = workflow.getOrganization().getMonthlyExecutionCount() != null
                ? workflow.getOrganization().getMonthlyExecutionCount()
                : 0;
        int limit = workflow.getOrganization().getMonthlyExecutionLimit() != null
                ? workflow.getOrganization().getMonthlyExecutionLimit()
                : 1000;
        if (used >= limit) {
            throw new IllegalStateException("Monthly execution limit reached for plan " + workflow.getOrganization().getPlan());
        }
        workflow.getOrganization().setMonthlyExecutionCount(used + 1);
    }

    private String buildTaskOutput(Task task, JsonNode config, int attempt, int maxAttempts) {
        ObjectNode output = baseOutput(task, "Task executed successfully", attempt, maxAttempts);
        output.put("configKeys", config.isObject() ? config.size() : 0);
        return writeJson(output);
    }

    private ObjectNode baseOutput(Task task, String message, int attempt, int maxAttempts) {
        ObjectNode output = objectMapper.createObjectNode();
        output.put("message", message);
        output.put("taskType", task.getType().name());
        output.put("attempt", attempt);
        output.put("maxAttempts", maxAttempts);
        return output;
    }

    private String writeJson(JsonNode node) {
        try {
            return objectMapper.writeValueAsString(node);
        } catch (Exception exception) {
            return "{\"message\":\"Task output could not be serialized\"}";
        }
    }

    private JsonNode parsePayload(String payload) {
        if (payload == null || payload.isBlank()) {
            return objectMapper.createObjectNode();
        }
        try {
            return objectMapper.readTree(payload);
        } catch (Exception ignored) {
            ObjectNode wrapper = objectMapper.createObjectNode();
            wrapper.put("raw", payload);
            return wrapper;
        }
    }

    private JsonNode readPath(JsonNode root, String path) {
        if (root == null || path == null || path.isBlank()) {
            return root;
        }
        JsonNode current = root;
        for (String segment : path.split("\\.")) {
            if (segment.isBlank()) {
                continue;
            }
            if (current == null || current.isMissingNode() || current.isNull()) {
                return MissingNode.getInstance();
            }
            if (current.isArray()) {
                try {
                    current = current.path(Integer.parseInt(segment));
                } catch (NumberFormatException exception) {
                    return MissingNode.getInstance();
                }
            } else {
                current = current.path(segment);
            }
        }
        return current;
    }

    private ArrayNode previewArray(ArrayNode source, int limit) {
        ArrayNode preview = objectMapper.createArrayNode();
        for (int index = 0; index < Math.min(source.size(), limit); index++) {
            preview.add(source.get(index));
        }
        return preview;
    }

    private String firstText(JsonNode config, String... fields) {
        for (String field : fields) {
            if (config.hasNonNull(field) && !config.path(field).asText("").isBlank()) {
                return config.path(field).asText().trim();
            }
        }
        return "";
    }

    private long firstLong(JsonNode config, String... fields) {
        for (String field : fields) {
            if (config.hasNonNull(field)) {
                return config.path(field).asLong(0);
            }
        }
        return 0;
    }

    private String bodyAsString(JsonNode body) {
        if (body == null || body.isMissingNode() || body.isNull()) {
            return null;
        }
        if (body.isTextual()) {
            return body.asText();
        }
        return body.toString();
    }

    private void applyHeaders(HttpRequest.Builder builder, JsonNode headers) {
        if (headers == null || !headers.isObject()) {
            return;
        }
        headers.fields().forEachRemaining(entry -> {
            if (!entry.getKey().isBlank() && !entry.getValue().asText("").isBlank()) {
                builder.header(entry.getKey(), entry.getValue().asText());
            }
        });
    }

    private boolean hasHeader(JsonNode headers, String expectedName) {
        if (headers == null || !headers.isObject()) {
            return false;
        }
        Iterator<String> names = headers.fieldNames();
        while (names.hasNext()) {
            if (names.next().equalsIgnoreCase(expectedName)) {
                return true;
            }
        }
        return false;
    }

    private JsonNode redactedValue(JsonNode value, String key) {
        String lowered = key.toLowerCase();
        if (lowered.contains("password") || lowered.contains("secret") || lowered.contains("token") || lowered.contains("key")) {
            return objectMapper.getNodeFactory().textNode("[redacted]");
        }
        return value == null ? objectMapper.nullNode() : value;
    }

    private String truncate(String value, int maxLength) {
        if (value == null || value.length() <= maxLength) {
            return value;
        }
        return value.substring(0, maxLength) + "...";
    }

    private void applyRequest(Task task, TaskCreateRequest request, String username) {
        task.setWorkflow(ensureWorkflowVisible(request.workflowId(), username));
        task.setName(request.name());
        task.setType(resolveTaskType(request.type()));
        task.setConfig(request.config());
        task.setOrderIndex(request.orderIndex() != null ? request.orderIndex() : 0);
        task.setRetryCount(request.retryCount() != null ? request.retryCount() : 0);
        task.setTimeoutSeconds(request.timeoutSeconds() != null ? request.timeoutSeconds() : 300);
    }

    private Workflow ensureWorkflowExists(Long workflowId) {
        return workflowRepository.findById(workflowId)
                .orElseThrow(() -> new ResourceNotFoundException("Workflow not found: " + workflowId));
    }

    private Workflow ensureWorkflowVisible(Long workflowId, String username) {
        Workflow workflow = ensureWorkflowExists(workflowId);
        User user = findUser(username);
        if (hasRole(user, "ROLE_SUPER_ADMIN")
                || workflow.getOrganization().getId().equals(user.getOrganization().getId())) {
            return workflow;
        }
        throw new ResourceNotFoundException("Workflow not found: " + workflowId);
    }

    private Task ensureTaskVisible(Task task, String username) {
        User user = findUser(username);
        if (hasRole(user, "ROLE_SUPER_ADMIN")
                || task.getWorkflow().getOrganization().getId().equals(user.getOrganization().getId())) {
            return task;
        }
        throw new ResourceNotFoundException("Task not found: " + task.getId());
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private boolean hasRole(User user, String roleName) {
        return user.getRoles().stream().anyMatch(role -> role.getName().equals(roleName));
    }

    private Task findTask(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + id));
    }

    private TaskType resolveTaskType(String value) {
        try {
            return TaskType.valueOf(value.toUpperCase());
        } catch (Exception exception) {
            return TaskType.CUSTOM_TOOL;
        }
    }

    private TaskResponse toTaskResponse(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getWorkflow().getId(),
                task.getWorkflow().getName(),
                task.getName(),
                task.getType(),
                task.getConfig(),
                task.getOrderIndex(),
                task.getRetryCount(),
                task.getTimeoutSeconds()
        );
    }

    private ExecutionLogResponse toExecutionLogResponse(ExecutionLog log) {
        return new ExecutionLogResponse(
                log.getId(),
                log.getWorkflow().getId(),
                log.getWorkflow().getName(),
                log.getTask() != null ? log.getTask().getId() : null,
                log.getTask() != null ? log.getTask().getName() : null,
                log.getStatus(),
                log.getInputData(),
                log.getOutputData(),
                log.getErrorMessage(),
                log.getStartedAt(),
                log.getCompletedAt(),
                log.getExecutionTimeMs()
        );
    }
}
