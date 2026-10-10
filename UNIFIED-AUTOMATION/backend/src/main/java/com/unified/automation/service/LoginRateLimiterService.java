package com.unified.automation.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

@Service
public class LoginRateLimiterService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int WINDOW_MINUTES = 15;

    // In-memory Caffeine cache: max 5 failed login attempts per username per 15 min
    private final Cache<String, Integer> failedAttemptsCache = Caffeine.newBuilder()
            .expireAfterWrite(WINDOW_MINUTES, TimeUnit.MINUTES)
            .maximumSize(10_000)
            .build();

    public boolean isBlocked(String username) {
        if (username == null || username.isBlank()) {
            return false;
        }
        Integer attempts = failedAttemptsCache.getIfPresent(username.trim().toLowerCase());
        return attempts != null && attempts >= MAX_FAILED_ATTEMPTS;
    }

    public void recordFailedAttempt(String username) {
        if (username == null || username.isBlank()) {
            return;
        }
        String key = username.trim().toLowerCase();
        Integer attempts = failedAttemptsCache.getIfPresent(key);
        int current = (attempts == null ? 0 : attempts) + 1;
        failedAttemptsCache.put(key, current);
    }

    public void resetAttempts(String username) {
        if (username == null || username.isBlank()) {
            return;
        }
        failedAttemptsCache.invalidate(username.trim().toLowerCase());
    }

    public int getFailedAttempts(String username) {
        if (username == null || username.isBlank()) {
            return 0;
        }
        Integer attempts = failedAttemptsCache.getIfPresent(username.trim().toLowerCase());
        return attempts == null ? 0 : attempts;
    }
}
