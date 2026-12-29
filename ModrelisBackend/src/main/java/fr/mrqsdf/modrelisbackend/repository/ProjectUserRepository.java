package fr.mrqsdf.modrelisbackend.repository;

import fr.mrqsdf.modrelisbackend.entity.ProjectUser;
import fr.mrqsdf.modrelisbackend.entity.ProjectUserId;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ProjectUserRepository extends JpaRepository<ProjectUser, ProjectUserId> {
    @EntityGraph(attributePaths = {"user", "role"})
    List<ProjectUser> findAllByProject_UuidOrderByUser_Username(UUID projectUuid);

    long countByProject_Uuid(UUID projectUuid);

    boolean existsByProject_UuidAndUser_UuidAndRole_AdminRoleFalseAndRole_Permissions_NameKey(
            UUID projectUuid, UUID userUuid, String permission);
}
