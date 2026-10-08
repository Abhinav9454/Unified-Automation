package com.unified.automation.repository;

import com.unified.automation.entity.AuditLog;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface AuditLogRepository extends MongoRepository<AuditLog, Long> {

    List<AuditLog> findByOrganizationIdOrderByCreatedAtDesc(Long organizationId);
}
