package fr.mrqsdf.modrelisbackend.dto.card.type;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateCardTypeDTO(@NotBlank(message = "Le titre du type est obligatoire")
                                @Size(
                                        max = 150,
                                        message = "Le titre ne doit pas dépasser 150 caractères"
                                )
                                String title) {
}
