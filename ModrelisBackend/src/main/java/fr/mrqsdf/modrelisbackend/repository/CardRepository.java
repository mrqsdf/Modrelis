package fr.mrqsdf.modrelisbackend.repository;

import fr.mrqsdf.modrelisbackend.entity.Card;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CardRepository extends JpaRepository<Card, UUID> {

    List<Card> findAllByProject_Uuid(UUID projectUuid);

    List<Card> findAllByProject_UuidAndCardType_Uuid(
            UUID projectUuid,
            UUID cardTypeUuid
    );

    Optional<Card> findByUuidAndProject_Uuid(
            UUID cardUuid,
            UUID projectUuid
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Card> findForUpdateByUuidAndProject_Uuid(UUID cardUuid, UUID projectUuid);
}
