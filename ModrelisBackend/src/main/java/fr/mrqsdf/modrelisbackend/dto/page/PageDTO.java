package fr.mrqsdf.modrelisbackend.dto.page;

import java.time.LocalDateTime;
import java.util.UUID;

public record PageDTO(UUID uuid, UUID projectUuid, UUID parentUuid, String title, String description,
                      LocalDateTime createdAt, LocalDateTime updatedAt) {}
