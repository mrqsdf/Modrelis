package fr.mrqsdf.modrelisbackend.service;

import fr.mrqsdf.modrelisbackend.dto.settings.SettingsDTO.*;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.entity.Permission;
import fr.mrqsdf.modrelisbackend.entity.ProjectUser;
import fr.mrqsdf.modrelisbackend.entity.ProjectUserId;
import fr.mrqsdf.modrelisbackend.entity.Role;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class SettingsService {
    private static final Set<String> DEFAULT_ROLES = Set.of(
            "ROLE_ADMIN", "ROLE_PROJECT_CREATOR", "ROLE_PROJECT_OWNER",
            "ROLE_PROJECT_EDITOR", "ROLE_PROJECT_READER");

    private final RoleRepository roles;
    private final PermissionRepository permissions;
    private final ProjectRepository projects;
    private final UserRepository users;
    private final ProjectUserRepository members;

    public SettingsService(RoleRepository roles, PermissionRepository permissions, ProjectRepository projects,
                           UserRepository users, ProjectUserRepository members) {
        this.roles = roles;
        this.permissions = permissions;
        this.projects = projects;
        this.users = users;
        this.members = members;
    }

    @Transactional(readOnly = true)
    public List<RoleView> roles() {
        return roles.findAll().stream().map(this::roleView).toList();
    }

    @Transactional(readOnly = true)
    public List<PermissionView> permissions() {
        return permissions.findAll().stream()
                .map(permission -> new PermissionView(permission.getUuid(), permission.getNameKey())).toList();
    }

    @Transactional(readOnly = true)
    public List<ProjectOption> projects() {
        return projects.findAll().stream()
                .map(project -> new ProjectOption(project.getUuid(), project.getName())).toList();
    }

    @Transactional
    public RoleView createRole(RoleInput input) {
        String name = input.name().strip();
        rejectReservedName(name);
        rejectDuplicateName(name, input.adminRole());
        return roleView(roles.save(new Role(name, input.adminRole(), resolvePermissions(input.permissionIds()))));
    }

    @Transactional
    public RoleView updateRole(UUID roleId, RoleInput input) {
        Role role = requireRole(roleId);
        String name = input.name().strip();
        if (isProtected(role) || role.isAdminRole() != input.adminRole()) {
            throw new ApiException(ApiInfo.INVALID_REQUEST_DATA);
        }
        if (!role.getName().equals(name)) {
            if (isDefault(role)) {
                throw new ApiException(ApiInfo.INVALID_REQUEST_DATA);
            }
            rejectReservedName(name);
            rejectDuplicateName(name, role.isAdminRole());
            role.setName(name);
        }
        var selected = resolvePermissions(input.permissionIds());
        role.getPermissions().stream()
                .filter(permission -> !input.permissionIds().contains(permission.getUuid()))
                .toList().forEach(role::removePermission);
        selected.forEach(role::addPermission);
        return roleView(role);
    }

    @Transactional(readOnly = true)
    public List<MemberView> members(UUID projectId) {
        if (!projects.existsById(projectId)) {
            throw new ApiException(ApiInfo.PROJECT_NOT_FOUND);
        }
        return members.findAllByProject_UuidOrderByUser_Username(projectId).stream().map(this::memberView).toList();
    }

    @Transactional
    public MemberView saveMember(UUID projectId, UUID userId, UUID roleId) {
        var project = projects.findById(projectId).orElseThrow(() -> new ApiException(ApiInfo.PROJECT_NOT_FOUND));
        var user = users.findById(userId).orElseThrow(() -> new ApiException(ApiInfo.USER_NOT_FOUND));
        Role role = requireRole(roleId);
        if (role.isAdminRole()) {
            throw new ApiException(ApiInfo.INVALID_REQUEST_DATA);
        }
        var membership = members.findById(new ProjectUserId(projectId, userId))
                .orElseGet(() -> new ProjectUser(project, user, role));
        membership.setRole(role);
        return memberView(members.save(membership));
    }

    @Transactional
    public void removeMember(UUID projectId, UUID userId) {
        members.deleteById(new ProjectUserId(projectId, userId));
    }

    @Transactional
    public void setGlobalRole(UUID userId, UUID roleId, UUID signedInUserId) {
        var user = users.findById(userId).orElseThrow(() -> new ApiException(ApiInfo.USER_NOT_FOUND));
        Role role = roleId == null ? null : requireRole(roleId);
        if ((role != null && !role.isAdminRole())
                || (userId.equals(signedInUserId) && (role == null || !isProtected(role)))) {
            throw new ApiException(ApiInfo.INVALID_REQUEST_DATA);
        }
        user.setRole(role);
    }

    private Role requireRole(UUID id) {
        return roles.findById(id).orElseThrow(() -> new ApiException(ApiInfo.ROLE_NOT_FOUND));
    }

    private List<Permission> resolvePermissions(Set<UUID> ids) {
        List<Permission> selected = permissions.findAllById(ids);
        if (selected.size() != ids.size()) {
            throw new ApiException(ApiInfo.INVALID_REQUEST_DATA);
        }
        return selected;
    }

    private void rejectReservedName(String name) {
        if (DEFAULT_ROLES.stream().anyMatch(name::equalsIgnoreCase)) {
            throw new ApiException(ApiInfo.DATA_CONFLICT);
        }
    }

    private void rejectDuplicateName(String name, boolean adminRole) {
        if (roles.existsByNameAndAdminRole(name, adminRole)) {
            throw new ApiException(ApiInfo.DATA_CONFLICT);
        }
    }

    private boolean isDefault(Role role) {
        return DEFAULT_ROLES.contains(role.getName());
    }

    private boolean isProtected(Role role) {
        return role.isAdminRole() && "ROLE_ADMIN".equals(role.getName());
    }

    private RoleView roleView(Role role) {
        return new RoleView(role.getUuid(), role.getName(), role.isAdminRole(),
                role.getPermissions().stream().map(Permission::getUuid).collect(Collectors.toSet()),
                isProtected(role), isDefault(role));
    }

    private MemberView memberView(ProjectUser membership) {
        var user = membership.getUser();
        return new MemberView(user.getUuid(), user.getUsername(), user.getMail(), membership.getRole().getUuid());
    }
}
