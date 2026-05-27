package com.hospital.controller;

import com.hospital.dto.DTOs.*;
import com.hospital.entity.AppUser;
import com.hospital.repository.AppUserRepository;
import com.hospital.security.JwtUtil;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.security.authentication.*;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Login and register endpoints")
public class AuthController {

    private final AuthenticationManager authManager;
    private final UserDetailsService    userDetailsService;
    private final JwtUtil               jwtUtil;
    private final AppUserRepository     userRepo;
    private final PasswordEncoder       passwordEncoder;

    @Value("${jwt.expiration}")
    private long jwtExpirationMs;

    @PostMapping("/login")
    @Operation(summary = "Authenticate and receive a JWT token")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest req) {
        authManager.authenticate(
            new UsernamePasswordAuthenticationToken(req.getUsername(), req.getPassword())
        );

        AppUser user = userRepo.findByUsername(req.getUsername())
            .orElseThrow(() -> new RuntimeException("User not found"));

        UserDetails userDetails = userDetailsService.loadUserByUsername(req.getUsername());
        String token = jwtUtil.generateToken(userDetails, user.getRole().name());

        return ResponseEntity.ok(ApiResponse.success("Login successful", AuthResponse.builder()
            .accessToken(token)
            .tokenType("Bearer")
            .expiresIn(jwtExpirationMs)
            .role(user.getRole().name())
            .username(user.getUsername())
            .build()));
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new user account (PATIENT role by default)")
    public ResponseEntity<ApiResponse<String>> register(@Valid @RequestBody LoginRequest req) {
        if (userRepo.existsByUsername(req.getUsername())) {
            return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error("Username already exists"));
        }

        AppUser user = AppUser.builder()
            .username(req.getUsername())
            .password(passwordEncoder.encode(req.getPassword()))
            .role(AppUser.Role.PATIENT)
            .build();

        userRepo.save(user);
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success("User registered. Please login.", null));
    }
}
