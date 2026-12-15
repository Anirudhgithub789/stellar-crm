package com.stellarcrm.backend.controller;

import com.stellarcrm.backend.dto.*;
import com.stellarcrm.backend.entity.User;
import com.stellarcrm.backend.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public User me(Authentication auth) {
        return authService.me(auth.getName());
    }

    @PutMapping("/me")
    public AuthResponse updateMe(Authentication auth, @RequestBody User changes) {
        return authService.updateMe(auth.getName(), changes);
    }

    @PostMapping("/change-password")
    public Map<String, String> changePassword(Authentication auth, @RequestBody ChangePasswordRequest request) {
        authService.changePassword(auth.getName(), request);
        return Map.of("message", "Password changed");
    }

    @PostMapping("/forgot-password")
    public Map<String, String> forgotPassword(@RequestBody PasswordResetRequest request) {
        authService.forgotPassword(request);
        return Map.of("message", "If an account exists for this email, a reset code has been sent");
    }

    @PostMapping("/verify-otp")
    public Map<String, String> verifyOtp(@RequestBody PasswordResetRequest request) {
        authService.verifyOtp(request);
        return Map.of("message", "Code verified");
    }

    @PostMapping("/reset-password")
    public Map<String, String> resetPassword(@RequestBody PasswordResetRequest request) {
        authService.resetPassword(request);
        return Map.of("message", "Password updated");
    }
}
