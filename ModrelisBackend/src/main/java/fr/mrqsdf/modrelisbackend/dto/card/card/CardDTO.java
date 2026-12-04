package fr.mrqsdf.modrelisbackend.dto.card.card;

import fr.mrqsdf.modrelisbackend.storage.file.json.CardFieldJson;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record CardDTO(String title, UUID uuid, UUID cardTypeUUID, String description, List<CardFieldJson> fieldValues, LocalDateTime createdAt, LocalDateTime updatedAt) {
}
