package com.unified.automation.dto.response;

import com.unified.automation.util.DateUtils;

import java.time.OffsetDateTime;

public class ApiResponse<T> {

    private final boolean success;
    private final String message;
    private final T data;
    private final OffsetDateTime timestamp;

    private ApiResponse(boolean success, String message, T data, OffsetDateTime timestamp) {
        this.success = success;
        this.message = message;
        this.data = data;
        this.timestamp = timestamp;
    }

    public static <T> ApiResponse<T> success(String message, T data) {
        return new ApiResponse<>(true, message, data, DateUtils.nowUtc());
    }

    public static <T> ApiResponse<T> failure(String message, T data) {
        return new ApiResponse<>(false, message, data, DateUtils.nowUtc());
    }

    public boolean isSuccess() {
        return success;
    }

    public String getMessage() {
        return message;
    }

    public T getData() {
        return data;
    }

    public OffsetDateTime getTimestamp() {
        return timestamp;
    }
}
