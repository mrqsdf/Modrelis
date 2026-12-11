package fr.mrqsdf.modrelisbackend.service;

import fr.mrqsdf.modrelisbackend.entity.Permission;
import fr.mrqsdf.modrelisbackend.entity.Role;
import fr.mrqsdf.modrelisbackend.repository.PermissionRepository;
import fr.mrqsdf.modrelisbackend.repository.RoleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

@Service
public class DefaultRolesService {

    private static final List<String> GLOBAL_ADMIN_PERMISSIONS = List.of(
            "user.read_user", "user.create_user", "user.update_user", "user.delete_user",
            "role.read_role", "role.create_role", "role.update_role", "role.delete_role",
            "permission.read_permission", "permission.create_permission",
            "permission.update_permission", "permission.delete_permission"
    );

    private static final List<String> PROJECT_READER_PERMISSIONS = List.of(
            "project.read_project", "card.read_card_type", "card.read_card", "page.read_page"
    );

    private static final List<String> PROJECT_EDITOR_PERMISSIONS = List.of(
            "project.update_project",
            "card.create_card", "card.update_card", "card.delete_card",
            "card.create_card_type", "card.update_card_type", "card.delete_card_type",
            "page.create_page", "page.update_page", "page.delete_page"
    );

    private static final List<String> PROJECT_OWNER_PERMISSIONS = List.of(
            "project.delete_project", "project.manage_members"
    );

    private final PermissionRepository permissionRepository;
    private final RoleRepository roleRepository;

    public DefaultRolesService(PermissionRepository permissionRepository, RoleRepository roleRepository) {
        this.permissionRepository = permissionRepository;
        this.roleRepository = roleRepository;
    }

    @Transactional
    public void createMissingDefaults() {
        Permission createProject = resolvePermission("project.create_project");
        List<Permission> globalAdmin = new ArrayList<>(resolvePermissions(GLOBAL_ADMIN_PERMISSIONS));
        globalAdmin.add(createProject);

        List<Permission> reader = resolvePermissions(PROJECT_READER_PERMISSIONS);
        List<Permission> editor = new ArrayList<>(reader);
        editor.addAll(resolvePermissions(PROJECT_EDITOR_PERMISSIONS));
        List<Permission> owner = new ArrayList<>(editor);
        owner.addAll(resolvePermissions(PROJECT_OWNER_PERMISSIONS));

        createRoleIfMissing("ROLE_ADMIN", true, globalAdmin);
        createRoleIfMissing("ROLE_PROJECT_CREATOR", true, List.of(createProject));
        createRoleIfMissing("ROLE_PROJECT_OWNER", false, owner);
        createRoleIfMissing("ROLE_PROJECT_EDITOR", false, editor);
        createRoleIfMissing("ROLE_PROJECT_READER", false, reader);
    }

    private List<Permission> resolvePermissions(List<String> codes) {
        return codes.stream().map(this::resolvePermission).toList();
    }

    private Permission resolvePermission(String code) {
        String key = "permission." + code;
        return permissionRepository.findByNameKey(key + ".name")
                .orElseGet(() -> permissionRepository.save(new Permission(key + ".name", key + ".description")));
    }

    private void createRoleIfMissing(String name, boolean adminRole, Collection<Permission> permissions) {
        if (!roleRepository.existsByNameAndAdminRole(name, adminRole)) {
            roleRepository.save(new Role(name, adminRole, permissions));
        }
    }
}
