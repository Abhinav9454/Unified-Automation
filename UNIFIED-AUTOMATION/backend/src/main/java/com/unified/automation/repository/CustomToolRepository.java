package com.unified.automation.repository;

import com.unified.automation.entity.CustomTool;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.ArrayList;
import java.util.List;

public interface CustomToolRepository extends MongoRepository<CustomTool, Long> {

    List<CustomTool> findByActiveTrueAndOrganization_IdOrderByCategoryAscNameAsc(Long organizationId);

    List<CustomTool> findByActiveTrueAndOrganizationIsNullOrderByCategoryAscNameAsc();

    default List<CustomTool> findActiveToolsForOrganization(Long organizationId) {
        List<CustomTool> tools = new ArrayList<>(findByActiveTrueAndOrganization_IdOrderByCategoryAscNameAsc(organizationId));
        tools.addAll(findByActiveTrueAndOrganizationIsNullOrderByCategoryAscNameAsc());
        tools.sort(java.util.Comparator.comparing(CustomTool::getCategory, java.util.Comparator.nullsLast(String::compareTo))
                .thenComparing(CustomTool::getName, java.util.Comparator.nullsLast(String::compareTo)));
        return tools;
    }
}
