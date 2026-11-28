package fr.mrqsdf.modrelisbackend.repository;

import fr.mrqsdf.modrelisbackend.entity.CardField;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CardFieldRepository extends JpaRepository<CardField, UUID> {
    List<CardField> findAllByCardType_UuidAndCardType_Project_Uuid(
            UUID cardTypeUuid,
            UUID projectUuid
    );

    Optional<CardField>
    findByUuidAndCardType_UuidAndCardType_Project_Uuid(
            UUID uuid,
            UUID cardTypeUuid,
            UUID projectUuid
    );
}
