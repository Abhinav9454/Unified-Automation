package com.unified.automation.mongo.repository;

import com.unified.automation.mongo.document.MongoUserDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface MongoUserRepository extends MongoRepository<MongoUserDocument, Long> {

    Optional<MongoUserDocument> findByUsername(String username);
}