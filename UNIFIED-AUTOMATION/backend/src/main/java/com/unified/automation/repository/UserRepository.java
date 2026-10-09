package com.unified.automation.repository;

import com.unified.automation.entity.User;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends MongoRepository<User, Long> {

    Optional<User> findByUsername(String username);

    @Override
    Optional<User> findById(Long id);

    boolean existsByUsername(String username);

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByUsernameAndIdNot(String username, Long id);

    boolean existsByEmailAndIdNot(String email, Long id);

    List<User> findByOrganizationIdOrderByCreatedAtDesc(Long organizationId);

    List<User> findByEnabledFalseOrderByCreatedAtDesc();

    long countByEnabledFalse();

    List<User> findAllByOrderByCreatedAtDesc();
}
