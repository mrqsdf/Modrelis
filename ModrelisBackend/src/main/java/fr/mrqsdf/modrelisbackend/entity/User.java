package fr.mrqsdf.modrelisbackend.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.annotations.UuidGenerator;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "users")
public class User {


    @Id
    @UuidGenerator
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "uuid", nullable = false, length = 36)
    private UUID uuid;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "username", nullable = false, length = 255)
    private String username;

    @Column(name = "mail", nullable = false)
    private String mail;

    @Column(name = "password", nullable = false)
    private String password;

    @Column(name = "new_user", nullable = false)
    private boolean newUser;

    @Column(name = "reset_password", nullable = false)
    private boolean resetPassword;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = "DATETIME(3)")
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false, columnDefinition = "DATETIME(3)"
    )
    private LocalDateTime updatedAt;

    //uniquement les rôles attribuer a l'utilisateur et qui son des rôles admin

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "role_uuid", nullable = true)
    private Role role;

    public User() {
    }

    public User(String username, String mail, String password) {
        this.username = username;
        this.mail = mail;
        this.password = password;
        this.newUser = true;
        this.resetPassword = false;
    }

    public UUID getUuid() {
        return uuid;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getMail() {
        return mail;
    }

    public void setMail(String mail) {
        this.mail = mail;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public boolean isNewUser() {
        return newUser;
    }

    public void setNewUser(boolean newUser) {
        this.newUser = newUser;
    }

    public boolean isResetPassword() {
        return resetPassword;
    }

    public void setResetPassword(boolean resetPassword) {
        this.resetPassword = resetPassword;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void updateTimer() {
        updatedAt = LocalDateTime.now();
    }


    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        if (role != null && !role.isAdminRole()) {
            throw new IllegalArgumentException("Le rôle doit être un rôle admin");
        }
        this.role = role;
    }

    public void removeRole() {
        this.role = null;
    }
}
