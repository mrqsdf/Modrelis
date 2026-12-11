package fr.mrqsdf.modrelisbackend.dto.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import org.hibernate.validator.constraints.Length;

public record CreateUserDTO(
        @NotBlank(message = "Username is required")
        @Length(min = 3, max = 255, message = "Username must be between 3 and 255 characters")
        String username,
        @NotBlank(message = "Email is required")
        @Email
        @Size(max = 255)
        String email,
        @NotBlank(message = "Password is required")
        @Length(min = 12, message = "Password must be at least 12 characters long")
        String password) {
}
