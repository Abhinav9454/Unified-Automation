package com.unified.automation.repository;

import com.unified.automation.entity.CustomTool;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CustomToolRepository extends JpaRepository<CustomTool, Long> {

    @Query("select t from CustomTool t where t.active = true and (t.organization.id = :organizationId or t.organization is null) order by t.category asc, t.name asc")
    List<CustomTool> findActiveToolsForOrganization(@Param("organizationId") Long organizationId);
}
