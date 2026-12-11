package fr.mrqsdf.modrelisbackend.repository;

import fr.mrqsdf.modrelisbackend.entity.Page;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PageRepository extends JpaRepository<Page, UUID> {
    List<Page> findAllByProject_UuidOrderByTitleAscUuidAsc(UUID projectUuid);

    Optional<Page> findByUuidAndProject_Uuid(UUID uuid, UUID projectUuid);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Page> findForUpdateByUuidAndProject_Uuid(UUID uuid, UUID projectUuid);

    boolean existsByParent_Uuid(UUID parentUuid);
}
