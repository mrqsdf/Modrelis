package fr.mrqsdf.modrelisbackend.dto.card.card;

import java.time.LocalDateTime;
import java.util.UUID;

public record CardDTO(String title, UUID uuid, UUID cardTypeUUID, LocalDateTime createdAt, LocalDateTime updatedAt) {
}
