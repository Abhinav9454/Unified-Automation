package com.unified.automation.dto.response;

import java.util.List;

public record ChatResponse(
        String answer,
        List<String> suggestions
) {
}
