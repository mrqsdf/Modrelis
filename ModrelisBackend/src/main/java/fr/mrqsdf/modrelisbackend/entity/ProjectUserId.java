package fr.mrqsdf.modrelisbackend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Embeddable
public class ProjectUserId implements Serializable {

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "project_uuid", nullable = false, length = 36)
    private UUID projectUuid;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "user_uuid", nullable = false, length = 36)
    private UUID userUuid;

    protected ProjectUserId() {
    }

    public ProjectUserId(UUID projectUuid, UUID userUuid) {
        this.projectUuid = projectUuid;
        this.userUuid = userUuid;
    }

    @Override
    public boolean equals(Object other) {
        if (!(other instanceof ProjectUserId id)) {
            return false;
        }
        return Objects.equals(projectUuid, id.projectUuid)
                && Objects.equals(userUuid, id.userUuid);
    }

    @Override
    public int hashCode() {
        return Objects.hash(projectUuid, userUuid);
    }
}