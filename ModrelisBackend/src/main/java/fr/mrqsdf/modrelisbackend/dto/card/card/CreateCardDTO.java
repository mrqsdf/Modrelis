package fr.mrqsdf.modrelisbackend.dto.card.card;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record CreateCardDTO(@NotBlank(message = "Le titre de la carte est obligatoire")
                            @Size(
                                    max = 255,
                                    message = "Le titre ne doit pas dépasser 255 caractères"
                            ) String title,
                            @NotNull(message = "Le type de carte est obligatoire") UUID cardTypeUUID) {
}
