package fr.mrqsdf.modrelisbackend.dto.project;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;
import java.util.UUID;

public record ProjectDTO(String name, UUID uuid, String description, LocalDateTime createdAt, LocalDateTime updatedAt,
                         @JsonInclude(JsonInclude.Include.NON_NULL) Long memberCount) {
    public ProjectDTO(String name, UUID uuid, String description, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this(name, uuid, description, createdAt, updatedAt, null);
    }
}
