package com.campus.chat.controller;

import com.campus.chat.model.User;
import com.campus.chat.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> payload) {
        String username = payload.get("username");
        String password = payload.get("password");

        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            if (password != null && password.equals(user.getPassword())) {
                user.setStatus("ONLINE");
                userRepository.save(user);
                return ResponseEntity.ok(user);
            } else {
                return ResponseEntity.status(401).body("Invalid Password");
            }
        }
        return ResponseEntity.status(404).body("User not found");
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(@RequestBody Map<String, String> payload) {
        String username = payload.get("username");
        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setStatus("OFFLINE");
            userRepository.save(user);
        }
        return ResponseEntity.ok("Logged out");
    }
}
