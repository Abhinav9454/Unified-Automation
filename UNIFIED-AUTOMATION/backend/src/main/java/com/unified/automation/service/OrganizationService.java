package com.unified.automation.service;

import com.unified.automation.dto.request.OrganizationRequest;
import com.unified.automation.dto.response.OrganizationResponse;
import com.unified.automation.entity.Organization;
import com.unified.automation.exception.ResourceNotFoundException;
import com.unified.automation.repository.OrganizationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class OrganizationService {

    private final OrganizationRepository organizationRepository;

    public OrganizationService(OrganizationRepository organizationRepository) {
        this.organizationRepository = organizationRepository;
    }

    public List<OrganizationResponse> getAllOrganizations() {
        return organizationRepository.findAll().stream().map(this::toResponse).toList();
    }

    public OrganizationResponse getOrganization(Long id) {
        return toResponse(findOrganization(id));
    }

    public OrganizationResponse createOrganization(OrganizationRequest request) {
        if (organizationRepository.existsByName(request.name())) {
            throw new IllegalArgumentException("Organization name already exists");
        }
        if (organizationRepository.existsBySlug(request.slug())) {
            throw new IllegalArgumentException("Organization slug already exists");
        }

        Organization organization = new Organization();
        applyRequest(organization, request);
        return toResponse(organizationRepository.save(organization));
    }

    public OrganizationResponse updateOrganization(Long id, OrganizationRequest request) {
        Organization organization = findOrganization(id);
        if (organizationRepository.existsByNameAndIdNot(request.name(), id)) {
            throw new IllegalArgumentException("Organization name already exists");
        }
        if (organizationRepository.existsBySlugAndIdNot(request.slug(), id)) {
            throw new IllegalArgumentException("Organization slug already exists");
        }

        applyRequest(organization, request);
        return toResponse(organizationRepository.save(organization));
    }

    public void deleteOrganization(Long id) {
        Organization organization = findOrganization(id);
        if ("platform".equals(organization.getSlug())) {
            throw new IllegalArgumentException("Platform organization cannot be deleted");
        }
        organizationRepository.delete(organization);
    }

    private Organization findOrganization(Long id) {
        return organizationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found: " + id));
    }

    private void applyRequest(Organization organization, OrganizationRequest request) {
        organization.setName(request.name());
        organization.setSlug(request.slug());
        organization.setDomain(request.domain());
        organization.setActive(request.active() == null || request.active());
    }

    private OrganizationResponse toResponse(Organization organization) {
        return new OrganizationResponse(
                organization.getId(),
                organization.getName(),
                organization.getSlug(),
                organization.getDomain(),
                organization.isActive(),
                organization.getCreatedAt(),
                organization.getUpdatedAt()
        );
    }
}
