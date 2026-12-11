package fr.mrqsdf.modrelisbackend.controller;

import fr.mrqsdf.modrelisbackend.configuration.ModrelisPrincipal;

import fr.mrqsdf.modrelisbackend.dto.settings.SettingsDTO.*;
import fr.mrqsdf.modrelisbackend.service.SettingsService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {
    private final SettingsService settings;

    public SettingsController(SettingsService settings) {
        this.settings = settings;
    }

    @GetMapping("/roles")
    public List<RoleView> roles() {
        return settings.roles();
    }

    @GetMapping("/permissions")
    public List<PermissionView> permissions() {
        return settings.permissions();
    }

    @PostMapping("/roles")
    @ResponseStatus(HttpStatus.CREATED)
    public RoleView createRole(@Valid @RequestBody RoleInput input) {
        return settings.createRole(input);
    }

    @PutMapping("/roles/{roleId}")
    public RoleView updateRole(@PathVariable UUID roleId, @Valid @RequestBody RoleInput input) {
        return settings.updateRole(roleId, input);
    }

    @GetMapping("/projects")
    public List<ProjectOption> projects() {
        return settings.projects();
    }

    @GetMapping("/projects/{projectId}/members")
    public List<MemberView> members(@PathVariable UUID projectId) {
        return settings.members(projectId);
    }

    @PutMapping("/projects/{projectId}/members/{userId}")
    public MemberView saveMember(@PathVariable UUID projectId, @PathVariable UUID userId,
                                 @Valid @RequestBody MemberInput input) {
        return settings.saveMember(projectId, userId, input.roleId());
    }

    @DeleteMapping("/projects/{projectId}/members/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(@PathVariable UUID projectId, @PathVariable UUID userId) {
        settings.removeMember(projectId, userId);
    }

    @PutMapping("/users/{userId}/global-role")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setGlobalRole(@PathVariable UUID userId, @RequestBody GlobalRoleInput input,
                              @AuthenticationPrincipal ModrelisPrincipal account) {
        settings.setGlobalRole(userId, input.roleId(), account.getUserId());
    }
}
