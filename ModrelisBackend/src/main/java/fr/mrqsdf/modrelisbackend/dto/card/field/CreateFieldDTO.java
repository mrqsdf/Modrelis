package fr.mrqsdf.modrelisbackend.dto.card.field;

import fr.mrqsdf.modrelisbackend.entity.FieldType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateFieldDTO(
        @NotBlank(message = "Le Nom du field est obligatoire")
        @Size(
                max = 150,
                message = "Le Nom du field ne doit pas dépasser 150 caractères"
        )
        String field,
        @NotNull(message = "Il es necessaire de savoir si ce field est obligatoire ou non")
        Boolean obligatory,
        @NotNull(message = "Le type de field est obligatoire") FieldType fieldType) {
}
