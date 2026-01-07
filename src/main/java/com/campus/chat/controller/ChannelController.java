package com.campus.chat.controller;

import com.campus.chat.model.Channel;
import com.campus.chat.repository.ChannelRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/channels")
public class ChannelController {

    @Autowired
    private ChannelRepository channelRepository;

    @GetMapping
    public List<Channel> getAllChannels() {
        // Ensure default channels exist
        if (channelRepository.count() == 0) {
            createDefaultChannel("General");
            createDefaultChannel("Sports");
            createDefaultChannel("Coding");
            createDefaultChannel("Canteen");
        }
        return channelRepository.findAll();
    }

    @PostMapping
    public Channel createChannel(@RequestBody Channel channel) {
        if (channelRepository.findByName(channel.getName()).isPresent()) {
            return channelRepository.findByName(channel.getName()).get();
        }
        channel.setType("PUBLIC");
        return channelRepository.save(channel);
    }

    private void createDefaultChannel(String name) {
        Channel c = new Channel();
        c.setName(name);
        c.setType("PUBLIC");
        c.setCreatedBy("SYSTEM");
        channelRepository.save(c);
    }
}
