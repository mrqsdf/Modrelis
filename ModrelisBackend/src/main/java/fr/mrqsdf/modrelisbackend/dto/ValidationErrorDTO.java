package fr.mrqsdf.modrelisbackend.dto;

public record ValidationErrorDTO(
        String field,
        String message
) {
}