package com.campus.chat.repository;

import com.campus.chat.model.Channel;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface ChannelRepository extends MongoRepository<Channel, String> {
    Optional<Channel> findByName(String name);
}
