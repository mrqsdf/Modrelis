package fr.mrqsdf.modrelisbackend.dto.card.type;

import java.time.LocalDateTime;
import java.util.UUID;

public record CardTypeDTO(String title, UUID uuid, String description, LocalDateTime createdAt, LocalDateTime updatedAt) {
}
