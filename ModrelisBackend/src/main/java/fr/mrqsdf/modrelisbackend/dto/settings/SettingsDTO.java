package fr.mrqsdf.modrelisbackend.dto.settings;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Set;
import java.util.UUID;

public final class SettingsDTO {
    private SettingsDTO() {
    }

    public record PermissionView(UUID id, String key) {
    }

    public record RoleView(UUID id, String name, boolean adminRole, Set<UUID> permissionIds,
                           boolean protectedRole, boolean fixedName) {
    }

    public record RoleInput(@NotBlank @Size(max = 255) String name, boolean adminRole,
                            @NotNull Set<@NotNull UUID> permissionIds) {
    }

    public record MemberView(UUID userId, String username, String email, UUID roleId) {
    }

    public record ProjectOption(UUID uuid, String name) {
    }

    public record MemberInput(@NotNull UUID roleId) {
    }

    public record GlobalRoleInput(UUID roleId) {
    }
}
