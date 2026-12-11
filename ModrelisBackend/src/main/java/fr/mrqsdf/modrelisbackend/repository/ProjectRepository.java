package fr.mrqsdf.modrelisbackend.repository;


import fr.mrqsdf.modrelisbackend.entity.Project;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProjectRepository extends JpaRepository<Project, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Project> findForUpdateByUuid(UUID uuid);

    @Query("""
            select membership.project
            from ProjectUser membership join membership.role.permissions permission
            where membership.user.uuid = :userId
              and membership.role.adminRole = false
              and permission.nameKey = :permission
            """)
    List<Project> findVisibleProjects(@Param("userId") UUID userId, @Param("permission") String permission);
}
