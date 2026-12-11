package fr.mrqsdf.modrelisbackend.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UuidGenerator;
import org.hibernate.type.SqlTypes;

import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "roles")
public class Role {

    @Id
    @UuidGenerator
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "uuid", nullable = false, length = 36)
    private UUID uuid;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "admin_role", nullable = false)
    private boolean adminRole;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "role_permissions",
            joinColumns = @JoinColumn(name = "role_uuid", nullable = false),
            inverseJoinColumns = @JoinColumn(name = "permission_uuid", nullable = false)
    )
    private Set<Permission> permissions = new HashSet<>();

    @OneToMany(mappedBy = "role")
    private List<User> users;

    public Set<Permission> getPermissions() {
        return permissions;
    }


    public Role() {
    }

    public Role(String name, boolean adminRole, Collection<Permission> permissions) {
        this.name = name;
        this.adminRole = adminRole;
        if (permissions != null) {
            permissions.forEach(this::addPermission);
        }
    }

    public UUID getUuid() {
        return uuid;
    }

    public String getName() {
        return name;
    }

    public boolean isAdminRole() {
        return adminRole;
    }

    public Set<Permission> getPermissionList() {
        return permissions;
    }

    public void addPermission(Permission permission) {
        permissions.add(permission);
        permission.getRoles().add(this);
    }

    public void removePermission(Permission permission) {
        permissions.remove(permission);
        permission.getRoles().remove(this);
    }

    public List<User> getUsers() {
        return users;
    }

    public void addUser(User user) {
        users.add(user);
        user.setRole(this);
    }

    public void removeUser(User user) {
        users.remove(user);
        user.setRole(null);
    }


    public void setName(String name) {
        this.name = name;
    }

    public void setAdminRole(boolean adminRole) {
        this.adminRole = adminRole;
    }
}
