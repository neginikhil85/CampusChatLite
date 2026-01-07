package com.campus.chat.controller;

import com.campus.chat.model.User;
import com.campus.chat.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/register")
    public ResponseEntity<User> registerUser(@RequestBody User user) {
        user.setStatus("ONLINE");
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            return ResponseEntity.status(409).build(); // 409 Conflict if user exists
        }
        return ResponseEntity.ok(userRepository.save(user));
    }

    @GetMapping
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @PostMapping("/read/{username}/{room}")
    public ResponseEntity<?> markRead(@PathVariable String username, @PathVariable String room) {
        return userRepository.findByUsername(username).map(user -> {
            user.getLastReadMap().put(room, System.currentTimeMillis());
            userRepository.save(user);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }
}
