package com.cardiovision.api.controller;

import com.cardiovision.api.service.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/request-otp")
    public ResponseEntity<?> requestOtp(@RequestBody Map<String, String> request) {
        try {
            String identifier = request.get("identifier");
            String type = request.get("type"); // "EMAIL" or "MOBILE"
            
            if (identifier == null || type == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "identifier and type are required"));
            }

            authService.requestOtp(identifier, type);
            return ResponseEntity.ok(Map.of("message", "OTP sent successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> request) {
        try {
            String identifier = request.get("identifier");
            String otp = request.get("otp");

            if (identifier == null || otp == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "identifier and otp are required"));
            }

            String token = authService.verifyOtp(identifier, otp);
            return ResponseEntity.ok(Map.of("token", token));
        } catch (Exception e) {
            return ResponseEntity.status(401).body(Map.of("error", e.getMessage()));
        }
    }
}
