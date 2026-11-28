package fr.mrqsdf.modrelisbackend.service;

import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.card.type.CardTypeDTO;
import fr.mrqsdf.modrelisbackend.entity.CardType;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.repository.CardTypeRepository;
import fr.mrqsdf.modrelisbackend.repository.ProjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class CardTypeService {

    private CardTypeRepository cardTypeRepository;
    private final ProjectRepository projectRepository;


    public CardTypeService(CardTypeRepository cardTypeRepository, ProjectRepository projectRepository) {
        this.cardTypeRepository = cardTypeRepository;
        this.projectRepository = projectRepository;
    }

    @Transactional(readOnly = true)
    public List<CardTypeDTO> getCardTypes(UUID projectUuid) {
        return cardTypeRepository.findAllByProject_Uuid(projectUuid)
                .stream()
                .map(cardType -> new CardTypeDTO(
                        cardType.getTitle(),
                        cardType.getUuid(),
                        cardType.getCreatedAt(),
                        cardType.getUpdatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public CardTypeDTO getCardType(UUID projectUuid, UUID carTypeUuid) {
        return cardTypeRepository.findByUuidAndProject_Uuid(carTypeUuid, projectUuid)
                .map(cardType -> new CardTypeDTO(
                        cardType.getTitle(),
                        cardType.getUuid(),
                        cardType.getCreatedAt(),
                        cardType.getUpdatedAt())
                ).orElseThrow(() ->
                        new ApiException(ApiInfo.CARD_TYPE_NOT_FOUND)
                );
    }

    @Transactional
    public CardType createCardType(
            String title,
            UUID projectUuid
    ) {
        Project project = projectRepository.findById(projectUuid)
                .orElseThrow(() ->
                        new ApiException(ApiInfo.PROJECT_NOT_FOUND)
                );

        CardType cardType = new CardType(title);
        project.addCardType(cardType);

        return cardTypeRepository.save(cardType);
    }

    @Transactional
    public void removeCardType(
            UUID projectUuid,
            UUID cardTypeUuid
    ) {
        CardType cardType = cardTypeRepository
                .findByUuidAndProject_Uuid(
                        cardTypeUuid,
                        projectUuid
                )
                .orElseThrow(() ->
                        new ApiException(ApiInfo.CARD_TYPE_NOT_FOUND)
                );

        cardTypeRepository.delete(cardType);
    }

}
