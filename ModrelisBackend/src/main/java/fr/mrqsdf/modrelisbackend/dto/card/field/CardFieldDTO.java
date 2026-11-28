package fr.mrqsdf.modrelisbackend.dto.card.field;

import fr.mrqsdf.modrelisbackend.entity.FieldType;

import java.util.UUID;

public record CardFieldDTO(String field, UUID uuid, boolean obligatory, FieldType fieldType) {
}
