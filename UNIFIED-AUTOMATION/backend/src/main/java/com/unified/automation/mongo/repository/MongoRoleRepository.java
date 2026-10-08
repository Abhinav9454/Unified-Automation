package com.unified.automation.mongo.repository;

import com.unified.automation.mongo.document.MongoRoleDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface MongoRoleRepository extends MongoRepository<MongoRoleDocument, Long> {

    Optional<MongoRoleDocument> findByName(String name);
}