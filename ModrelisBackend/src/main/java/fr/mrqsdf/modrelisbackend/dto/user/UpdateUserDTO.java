package fr.mrqsdf.modrelisbackend.dto.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

public record UpdateUserDTO(
        @NotBlank(message = "Email is mandatory")
        @Email
        @Size(max = 255)
        String email,
        @NotBlank(message = "Username is mandatory")
        @Size(min = 3, max = 255)
        String username
) {
}
