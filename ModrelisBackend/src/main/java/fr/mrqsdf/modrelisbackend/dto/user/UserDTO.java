package fr.mrqsdf.modrelisbackend.dto.user;

import java.util.UUID;

public record UserDTO(UUID id, String email, String username, UUID globalRoleId) {
}
