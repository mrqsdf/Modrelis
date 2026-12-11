package fr.mrqsdf.modrelisbackend.service;

import fr.mrqsdf.modrelisbackend.entity.Permission;
import fr.mrqsdf.modrelisbackend.entity.Role;
import fr.mrqsdf.modrelisbackend.repository.PermissionRepository;
import fr.mrqsdf.modrelisbackend.repository.RoleRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.mockito.ArgumentCaptor;

class DefaultRolesServiceTest {

    @Test
    void createsMissingRolesWithResolvedPermissionsAndPreservesExistingRoles() {
        var permissionRepository = mock(PermissionRepository.class);
        var roleRepository = mock(RoleRepository.class);
        var existingRead = new Permission("permission.project.read_project.name", "Existing description");
        when(permissionRepository.findByNameKey(existingRead.getNameKey())).thenReturn(Optional.of(existingRead));
        when(permissionRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(roleRepository.existsByNameAndAdminRole("ROLE_ADMIN", true)).thenReturn(true);

        new DefaultRolesService(permissionRepository, roleRepository).createMissingDefaults();

        var roles = ArgumentCaptor.forClass(Role.class);
        verify(roleRepository, times(4)).save(roles.capture());
        var created = roles.getAllValues().stream().collect(Collectors.toMap(Role::getName, role -> role));
        assertFalse(created.containsKey("ROLE_ADMIN"));

        var creator = created.get("ROLE_PROJECT_CREATOR");
        assertTrue(creator.isAdminRole());
        assertEquals(Set.of("permission.project.create_project.name"), keys(creator));

        var reader = created.get("ROLE_PROJECT_READER");
        var editor = created.get("ROLE_PROJECT_EDITOR");
        var owner = created.get("ROLE_PROJECT_OWNER");
        assertFalse(reader.isAdminRole());
        assertTrue(reader.getPermissions().contains(existingRead));
        assertTrue(keys(reader).containsAll(Set.of("permission.card.read_card.name", "permission.card.read_card_type.name")));
        assertFalse(keys(reader).contains("permission.project.update_project.name"));
        assertTrue(keys(editor).containsAll(keys(reader)));
        assertTrue(keys(editor).contains("permission.project.update_project.name"));
        assertFalse(keys(editor).contains("permission.project.manage_members.name"));
        assertTrue(keys(owner).containsAll(keys(editor)));
        assertTrue(keys(owner).contains("permission.project.manage_members.name"));
        assertFalse(keys(owner).contains("permission.project.create_project.name"));
    }

    private Set<String> keys(Role role) {
        return role.getPermissions().stream().map(Permission::getNameKey).collect(Collectors.toSet());
    }
}
