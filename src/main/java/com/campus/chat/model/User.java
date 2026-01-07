package com.campus.chat.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Document(collection = "users")
public class User {
    @Id
    private String id;
    private String username;
    private String password; // New: Simple password storage
    private String fullName;
    private String tagline;
    private String profileImage; // New: Path to image
    private String status; // ONLINE, OFFLINE

    // RoomID -> Timestamp
    private java.util.Map<String, Long> lastReadMap = new java.util.HashMap<>();
}
