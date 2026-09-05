package com.unified.automation.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.unified.automation.dto.response.AuditLogResponse;
import com.unified.automation.entity.AuditLog;
import com.unified.automation.entity.User;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.repository.AuditLogRepository;
import com.unified.automation.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@Transactional
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    public AuditLogService(AuditLogRepository auditLogRepository,
                           UserRepository userRepository,
                           ObjectMapper objectMapper) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
    }

    public List<AuditLogResponse> getAuditLogs(String username) {
        User user = findUser(username);
        return auditLogRepository.findByOrganizationIdOrderByCreatedAtDesc(user.getOrganization().getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public String exportAuditLogsCsv(String username) {
        List<AuditLogResponse> logs = getAuditLogs(username);
        StringBuilder csv = new StringBuilder();
        csv.append("Actor,Action,Target Type,Target Id,Metadata,Created At\n");
        DateTimeFormatter formatter = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
        for (AuditLogResponse log : logs) {
            csv.append(escapeCsv(log.actorUsername())).append(',')
                    .append(escapeCsv(log.action())).append(',')
                    .append(escapeCsv(log.targetType())).append(',')
                    .append(escapeCsv(log.targetId())).append(',')
                    .append(escapeCsv(log.metadata())).append(',')
                    .append(escapeCsv(log.createdAt() != null ? formatter.format(log.createdAt()) : null))
                    .append('\n');
        }
        return csv.toString();
    }

    public void record(User actor, String action, String targetType, String targetId, String metadata) {
        AuditLog log = new AuditLog();
        log.setOrganization(actor.getOrganization());
        log.setActor(actor);
        log.setAction(action);
        log.setTargetType(targetType);
        log.setTargetId(targetId);
        log.setMetadata(normalizeMetadata(metadata));
        auditLogRepository.save(log);
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }

    private AuditLogResponse toResponse(AuditLog log) {
        return new AuditLogResponse(
                log.getId(),
                log.getActor() != null ? log.getActor().getUsername() : null,
                log.getAction(),
                log.getTargetType(),
                log.getTargetId(),
                log.getMetadata(),
                log.getCreatedAt()
        );
    }

    private String escapeCsv(String value) {
        if (value == null) {
            return "\"\"";
        }
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    private String normalizeMetadata(String metadata) {
        if (metadata == null || metadata.isBlank()) {
            return null;
        }
        try {
            objectMapper.readTree(metadata);
            return metadata;
        } catch (Exception ignored) {
            try {
                return objectMapper.writeValueAsString(metadata);
            } catch (Exception exception) {
                return "\"metadata-unavailable\"";
            }
        }
    }
}
