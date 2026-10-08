package com.unified.automation.repository;

import com.unified.automation.entity.SystemSetting;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface SystemSettingRepository extends MongoRepository<SystemSetting, Long> {
    Optional<SystemSetting> findByKey(String key);
}
