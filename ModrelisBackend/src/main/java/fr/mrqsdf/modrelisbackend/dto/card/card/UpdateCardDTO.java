package fr.mrqsdf.modrelisbackend.dto.card.card;

import fr.mrqsdf.modrelisbackend.storage.file.json.CardFieldJson;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UpdateCardDTO(
        @NotBlank(message = "Le titre de la carte est obligatoire")
        @Size(max = 255, message = "Le titre ne doit pas dépasser 255 caractères")
        String title,
        String description,
        List<@NotNull(message = "Un champ de carte ne peut pas être null") CardFieldJson> fields
) {
}
