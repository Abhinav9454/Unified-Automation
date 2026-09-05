package com.unified.automation.controller;

import com.unified.automation.dto.request.ChatRequest;
import com.unified.automation.dto.response.ApiResponse;
import com.unified.automation.dto.response.ChatResponse;
import com.unified.automation.service.ChatAssistantService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/chat")
public class ChatController {

    private final ChatAssistantService chatAssistantService;

    public ChatController(ChatAssistantService chatAssistantService) {
        this.chatAssistantService = chatAssistantService;
    }

    @PostMapping("/assistant")
    @PreAuthorize("hasAnyRole('USER', 'ADMIN', 'SUPER_ADMIN')")
    public CompletableFuture<ResponseEntity<ApiResponse<ChatResponse>>> askAssistant(@Valid @RequestBody ChatRequest request,
                                                                                     Authentication authentication) {
        return chatAssistantService.reply(authentication.getName(), request.message(), request.history())
                .thenApply(reply -> ResponseEntity.ok(ApiResponse.success(
                        "Assistant replied successfully",
                        reply
                )));
    }
}
