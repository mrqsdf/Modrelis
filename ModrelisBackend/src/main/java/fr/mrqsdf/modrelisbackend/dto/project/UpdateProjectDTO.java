package fr.mrqsdf.modrelisbackend.dto.project;

import jakarta.validation.constraints.NotBlank;

public record UpdateProjectDTO(@NotBlank(message = "La description du projet est obligatoire") String description) {
}
