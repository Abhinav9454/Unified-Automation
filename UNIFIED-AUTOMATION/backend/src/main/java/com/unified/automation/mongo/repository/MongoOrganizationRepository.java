package com.unified.automation.mongo.repository;

import com.unified.automation.mongo.document.MongoOrganizationDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface MongoOrganizationRepository extends MongoRepository<MongoOrganizationDocument, Long> {

    Optional<MongoOrganizationDocument> findBySlug(String slug);
}