package com.example.demo;

import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.ErrorResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*") 
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthController(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/signup")
    public ResponseEntity<?> registerUser(@RequestBody SignupRequest request) {
        if (request.username() == null || request.username().trim().isEmpty()) {
            throw new BadRequestException("Username cannot be empty.");
        }
        if (request.password() == null || request.password().trim().isEmpty()) {
            throw new BadRequestException("Password cannot be empty.");
        }
        if (userRepository.existsByUsername(request.username().trim())) {
            throw new BadRequestException("Username '" + request.username().trim() + "' is already taken! Please choose another username.");
        }

        User user = new User();
        user.setUsername(request.username().trim());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setEmail(request.email());
        user.setContactNo(request.contactNo());
        user.setRole(request.role() != null && request.role().equalsIgnoreCase("ADMIN") ? Role.ADMIN : Role.USER);

        userRepository.save(user);
        return ResponseEntity.ok(Map.of("message", "User registered successfully! Please log in."));
    }

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@RequestBody LoginRequest request) {
        if (request.username() == null || request.username().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(new ErrorResponse(
                HttpStatus.BAD_REQUEST.value(),
                "Bad Request",
                "Username is required.",
                "/api/auth/login"
            ));
        }
        return userRepository.findByUsername(request.username().trim())
            .filter(user -> passwordEncoder.matches(request.password(), user.getPassword()))
            .<ResponseEntity<?>>map(user -> ResponseEntity.ok(new AuthResponse(
                "mock-jwt-token-key", 
                user.getUsername(), 
                user.getEmail(), 
                user.getContactNo(), 
                user.getRole().name()
            )))
            .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new ErrorResponse(
                HttpStatus.UNAUTHORIZED.value(),
                "Unauthorized",
                "Invalid username or password. Please verify your credentials and try again.",
                "/api/auth/login"
            )));
    }
}
