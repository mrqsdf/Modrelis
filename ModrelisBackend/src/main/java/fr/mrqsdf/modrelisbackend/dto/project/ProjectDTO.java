package fr.mrqsdf.modrelisbackend.dto.project;

import java.time.LocalDateTime;
import java.util.UUID;

public record ProjectDTO(String name, UUID uuid, LocalDateTime createdAt, LocalDateTime updatedAt) {
}
