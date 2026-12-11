package fr.mrqsdf.modrelisbackend.service;

import fr.mrqsdf.modrelisbackend.dto.card.field.CardFieldDTO;
import fr.mrqsdf.modrelisbackend.dto.card.field.CreateFieldDTO;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.entity.CardField;
import fr.mrqsdf.modrelisbackend.entity.CardType;
import fr.mrqsdf.modrelisbackend.entity.FieldType;
import fr.mrqsdf.modrelisbackend.entity.*;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.repository.CardFieldRepository;
import fr.mrqsdf.modrelisbackend.repository.CardTypeRepository;
import fr.mrqsdf.modrelisbackend.repository.ProjectRepository;
import jakarta.validation.Valid;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class CardFieldService {


    private final CardFieldRepository cardFieldRepository;
    private final ProjectRepository projectRepository;
    private final CardTypeRepository cardTypeRepository;
    private final ApplicationEventPublisher events;

    public CardFieldService(CardFieldRepository cardFieldRepository, ProjectRepository projectRepository,
                            CardTypeRepository cardTypeRepository, ApplicationEventPublisher events) {
        this.cardFieldRepository = cardFieldRepository;
        this.projectRepository = projectRepository;
        this.cardTypeRepository = cardTypeRepository;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public List<CardFieldDTO> getFields(UUID projectUuid, UUID cardTypeUuid) {
        return cardFieldRepository
                .findAllByCardType_UuidAndCardType_Project_Uuid(
                        cardTypeUuid,
                        projectUuid
                )
                .stream()
                .map(field -> new CardFieldDTO(
                        field.getField(),
                        field.getUuid(),
                        field.isObligatory(),
                        field.getType()
                ))
                .toList();
    }

    @Transactional
    public CardField createField(String title, boolean obligatory, FieldType fieldType, UUID cardTypeUuid, UUID projectUuid){
        projectRepository.findById(projectUuid)
                .orElseThrow(() ->
                        new ApiException(ApiInfo.PROJECT_NOT_FOUND)
                );

        CardType cardType = cardTypeRepository.findById(cardTypeUuid)
                .orElseThrow(() ->
                        new ApiException(ApiInfo.CARD_TYPE_NOT_FOUND)
                );

        if (!cardType.getProject().getUuid().equals(projectUuid)) {
            throw new ApiException(
                    ApiInfo.CARD_TYPE_WRONG_PROJECT
            );
        }

        CardField field = new CardField(cardType, title, fieldType, obligatory);

        var saved = cardFieldRepository.save(field);
        events.publishEvent(new FieldsChanged(projectUuid, cardTypeUuid));
        return saved;

    }

    @Transactional
    public void removeCardField(UUID uuid, UUID cardTypeUuid, UUID projectUuid){
        CardField card = cardFieldRepository
                .findByUuidAndCardType_UuidAndCardType_Project_Uuid(
                        uuid,
                        cardTypeUuid,
                        projectUuid
                )
                .orElseThrow(() ->
                        new ApiException(ApiInfo.CARD_FIELD_NOT_FOUND)
                );

        cardFieldRepository.delete(card);
        events.publishEvent(new FieldsChanged(projectUuid, cardTypeUuid));
    }


    @Transactional
    public CardField updateCardField(UUID uuid, UUID cardTypeUuid, UUID projectUuid, @Valid CreateFieldDTO request) {
        CardField cardField = cardFieldRepository
                .findByUuidAndCardType_UuidAndCardType_Project_Uuid(
                        uuid,
                        cardTypeUuid,
                        projectUuid
                )
                .orElseThrow(() ->
                        new ApiException(ApiInfo.CARD_FIELD_NOT_FOUND)
                );

        cardField.setField(request.field());
        cardField.setObligatory(request.obligatory());
        cardField.setType(request.fieldType());

        var saved = cardFieldRepository.save(cardField);
        events.publishEvent(new FieldsChanged(projectUuid, cardTypeUuid));
        return saved;
    }

    public record FieldsChanged(UUID projectUuid, UUID cardTypeUuid) {}
}
