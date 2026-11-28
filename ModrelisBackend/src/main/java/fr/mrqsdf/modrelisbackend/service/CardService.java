package fr.mrqsdf.modrelisbackend.service;

import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.card.card.CardDTO;
import fr.mrqsdf.modrelisbackend.entity.Card;
import fr.mrqsdf.modrelisbackend.entity.CardType;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.repository.CardRepository;
import fr.mrqsdf.modrelisbackend.repository.CardTypeRepository;
import fr.mrqsdf.modrelisbackend.repository.ProjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class CardService {

    private final CardRepository cardRepository;
    private final CardTypeRepository cardTypeRepository;
    private final ProjectRepository projectRepository;


    public CardService(CardRepository cardRepository, CardTypeRepository cardTypeRepository, ProjectRepository projectRepository) {
        this.cardRepository = cardRepository;
        this.cardTypeRepository = cardTypeRepository;
        this.projectRepository = projectRepository;
    }

    @Transactional(readOnly = true)
    public List<CardDTO> getCards(UUID projectUuid) {
        return cardRepository.findAllByProject_Uuid(projectUuid)
                .stream()
                .map(card -> new CardDTO(
                        card.getTitle(),
                        card.getUuid(),
                        card.getCardType().getUuid(),
                        card.getCreatedAt(),
                        card.getUpdatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CardDTO> getCardsByType(UUID projectUuid, UUID cardTypeUuid) {
        return cardRepository
                .findAllByProject_UuidAndCardType_Uuid(
                        projectUuid,
                        cardTypeUuid
                )
                .stream()
                .map(card -> new CardDTO(
                        card.getTitle(),
                        card.getUuid(),
                        card.getCardType().getUuid(),
                        card.getCreatedAt(),
                        card.getUpdatedAt()
                ))
                .toList();
    }

    @Transactional
    public Card createCard(
            String title,
            UUID cardTypeUuid,
            UUID projectUuid
    ) {
        Project project = projectRepository.findById(projectUuid)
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

        Card card = new Card(title, cardType);
        project.addCard(card);

        return cardRepository.save(card);
    }

    @Transactional
    public void removeCard(
            UUID projectUuid,
            UUID cardUuid
    ) {
        Card card = cardRepository
                .findByUuidAndProject_Uuid(
                        cardUuid,
                        projectUuid
                )
                .orElseThrow(() ->
                        new ApiException(ApiInfo.CARD_NOT_FOUND)
                );

        cardRepository.delete(card);
    }

    @Transactional(readOnly = true)
    public CardDTO getCard(
            UUID projectUuid,
            UUID cardUuid
    ) {
        return cardRepository
                .findByUuidAndProject_Uuid(cardUuid, projectUuid)
                .map(card -> new CardDTO(
                        card.getTitle(),
                        card.getUuid(),
                        card.getCardType().getUuid(),
                        card.getCreatedAt(),
                        card.getUpdatedAt()
                ))
                .orElseThrow(() ->
                        new ApiException(ApiInfo.CARD_NOT_FOUND)
                );
    }
}
