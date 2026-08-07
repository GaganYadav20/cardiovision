package com.cardiovision.api.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestTemplate;
import java.util.Map;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Flux;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${ai.service.url}")
    private String aiServiceUrl;

    @PostMapping
    public ResponseEntity<?> chat(@RequestBody Map<String, String> payload, jakarta.servlet.http.HttpServletRequest httpRequest) {
        String message = payload.get("message");
        if (message == null || message.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Message is required"));
        }

        try {
            String aiUrl = aiServiceUrl + "/ai/rag/chat";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            String authHeader = httpRequest.getHeader("Authorization");
            if (authHeader != null) {
                headers.set("Authorization", authHeader);
            }

            Map<String, Object> requestBody = Map.of(
                "message", message
            );

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(requestBody, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(aiUrl, request, Map.class);

            return ResponseEntity.ok(response.getBody());
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<String> streamChat(@RequestBody Map<String, String> payload, jakarta.servlet.http.HttpServletRequest httpRequest) {
        String message = payload.get("message");
        if (message == null || message.trim().isEmpty()) {
            return Flux.just("data: {\"error\": \"Message is required\"}\n\n");
        }

        Map<String, Object> requestBody = Map.of(
            "message", message
        );

        String authHeader = httpRequest.getHeader("Authorization");
        
        return WebClient.builder().build().post()
                .uri(aiServiceUrl + "/ai/rag/chat/stream")
                .header(HttpHeaders.AUTHORIZATION, authHeader != null ? authHeader : "")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(requestBody)
                .retrieve()
                .bodyToFlux(String.class);
    }

    @DeleteMapping("/clear")
    public ResponseEntity<?> clearChat(jakarta.servlet.http.HttpServletRequest httpRequest) {
        try {
            String aiUrl = aiServiceUrl + "/ai/rag/chat/clear";
            HttpHeaders headers = new HttpHeaders();
            String authHeader = httpRequest.getHeader("Authorization");
            if (authHeader != null) {
                headers.set("Authorization", authHeader);
            }
            restTemplate.exchange(aiUrl, org.springframework.http.HttpMethod.DELETE,
                    new HttpEntity<>(headers), Map.class);
            return ResponseEntity.ok(Map.of("message", "Chat history cleared"));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
