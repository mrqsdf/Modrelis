package fr.mrqsdf.modrelisbackend.repository;

import fr.mrqsdf.modrelisbackend.entity.CardType;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CardTypeRepository extends JpaRepository<CardType, UUID> {
    List<CardType> findAllByProject_Uuid(UUID projectUuid);

    Optional<CardType> findByUuidAndProject_Uuid(UUID cardTypeUuid, UUID projectUuid);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<CardType> findForUpdateByUuid(UUID cardTypeUuid);
}
