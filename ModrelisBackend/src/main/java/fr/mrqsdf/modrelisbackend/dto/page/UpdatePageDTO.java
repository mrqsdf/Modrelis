package fr.mrqsdf.modrelisbackend.dto.page;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdatePageDTO(@NotBlank @Size(max = 255) String title,
                            @Size(max = 32768) String description) {}
