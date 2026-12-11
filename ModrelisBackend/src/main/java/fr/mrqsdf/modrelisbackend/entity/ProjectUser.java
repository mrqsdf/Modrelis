package fr.mrqsdf.modrelisbackend.entity;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;

@Entity
@Table(name = "project_users")
public class ProjectUser {

    @EmbeddedId
    private ProjectUserId id;

    @MapsId("projectUuid")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_uuid", nullable = false)
    private Project project;

    @MapsId("userUuid")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_uuid", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "role_uuid", nullable = false)
    private Role role;

    protected ProjectUser() {
    }

    public ProjectUser(Project project, User user, Role role) {
        this.id = new ProjectUserId(project.getUuid(), user.getUuid());
        this.project = project;
        this.user = user;
        setRole(role);
    }

    public User getUser() {
        return user;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        if (role.isAdminRole()) {
            throw new IllegalArgumentException("Cannot assign an admin role to a project user.");
        }
        this.role = role;
    }
}
