package com.campus.chat.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Document(collection = "channels")
public class Channel {
    @Id
    private String id;
    private String name; // e.g., "Exam Prep", "Hostel 4"
    private String type; // PUBLIC, PRIVATE
    private String createdBy;
}
