package fr.mrqsdf.modrelisbackend.dto.page;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record CreatePageDTO(@NotBlank @Size(max = 255) String title,
                            @Size(max = 32768) String description, UUID parentUuid) {}
