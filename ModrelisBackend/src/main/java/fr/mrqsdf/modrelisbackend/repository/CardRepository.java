package fr.mrqsdf.modrelisbackend.repository;

import fr.mrqsdf.modrelisbackend.entity.Card;
import org.springframework.data.jpa.repository.JpaRepository;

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

}
