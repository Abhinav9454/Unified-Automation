package com.unified.automation.repository;

import com.unified.automation.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    List<AuditLog> findByOrganizationIdOrderByCreatedAtDesc(Long organizationId);
}
