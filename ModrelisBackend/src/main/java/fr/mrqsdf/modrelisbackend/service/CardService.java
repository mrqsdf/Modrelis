package fr.mrqsdf.modrelisbackend.service;

import fr.mrqsdf.modrelisbackend.dto.card.card.UpdateCardDTO;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.card.card.CardDTO;
import fr.mrqsdf.modrelisbackend.entity.Card;
import fr.mrqsdf.modrelisbackend.entity.CardType;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.repository.CardRepository;
import fr.mrqsdf.modrelisbackend.repository.CardTypeRepository;
import fr.mrqsdf.modrelisbackend.repository.ProjectRepository;
import fr.mrqsdf.modrelisbackend.storage.file.FileManager;
import fr.mrqsdf.modrelisbackend.storage.file.json.CardFieldJson;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import fr.mrqsdf.modrelisbackend.storage.file.json.CardJson;

import java.time.Duration;
import java.util.Optional;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class CardService {

    private final CardRepository cardRepository;
    private final CardTypeRepository cardTypeRepository;
    private final ProjectRepository projectRepository;
    private final FileManager fileManager;

    private final Cache<CardKey, Optional<CardJson>> cardContentCache = Caffeine.newBuilder()
            .maximumSize(1_000)
            .expireAfterWrite(Duration.ofMinutes(5))
            .build();


    public CardService(CardRepository cardRepository, CardTypeRepository cardTypeRepository, ProjectRepository projectRepository, FileManager fileManager) {
        this.cardRepository = cardRepository;
        this.cardTypeRepository = cardTypeRepository;
        this.projectRepository = projectRepository;
        this.fileManager = fileManager;
    }

    @Transactional(readOnly = true)
    public List<CardDTO> getCards(UUID projectUuid) {
        return cardRepository.findAllByProject_Uuid(projectUuid)
                .stream()
                .map(card -> toCardDTO(projectUuid, card))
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
                .map(card -> toCardDTO(projectUuid, card))
                .toList();
    }

    @Transactional(readOnly = true)
    public CardDTO getCard(UUID projectUuid, UUID cardUuid) {
        Card card = cardRepository.findByUuidAndProject_Uuid(cardUuid, projectUuid)
                .orElseThrow(() -> new ApiException(ApiInfo.CARD_NOT_FOUND));

        return toCardDTO(projectUuid, card);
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

        List<CardFieldJson> fields = cardType.getCardFields()
                .stream()
                .map(field -> new CardFieldJson(
                        field.getField(),
                        ""
                ))
                .toList();


        Card savedCard = cardRepository.saveAndFlush(card);
        fileManager.saveCard(savedCard, "", fields);
        savedCard.setFileContent("", fields);
        return savedCard;
    }

    @Transactional
    public void removeCard(
            UUID projectUuid,
            UUID cardUuid
    ) {
        Card card = requireCardForUpdate(projectUuid, cardUuid);

        cardRepository.delete(card);
    }

    @Transactional
    public Card moveCard(UUID projectUuid, UUID cardUuid, UUID newCardTypeUuid) {
        Card card = requireCardForUpdate(projectUuid, cardUuid);

        CardType newCardType = cardTypeRepository
                .findById(newCardTypeUuid)
                .orElseThrow(() ->
                        new ApiException(ApiInfo.CARD_TYPE_NOT_FOUND)
                );

        if (!newCardType.getProject().getUuid().equals(projectUuid)) {
            throw new ApiException(
                    ApiInfo.CARD_TYPE_WRONG_PROJECT
            );
        }

        loadFileContent(projectUuid, card);
        card.setCardType(newCardType);
        card.updateTimer();
        return cardRepository.saveAndFlush(card);
    }

    @Transactional
    public Card updateCard(UUID projectUuid, UpdateCardDTO updateCardDTO, UUID cardUuid) {
        Card card = requireCardForUpdate(projectUuid, cardUuid);
        card.setTitle(updateCardDTO.title());
        return saveCard(card, projectUuid, updateCardDTO.description(), updateCardDTO.fields(), false);
    }

    @Transactional
    public void autosave(UUID projectUuid, UUID cardUuid, String title, String description,
                         Map<String, String> changedFields) {
        Card card = requireCardForUpdate(projectUuid, cardUuid);
        var current = fileManager.loadCardJson(projectUuid, cardUuid).orElse(null);
        var fields = new LinkedHashMap<String, String>();
        if (current != null && current.fields() != null) {
            for (var field : current.fields()) {
                if (field != null) fields.put(field.key(), field.value());
            }
        }
        fields.putAll(changedFields);
        if (title != null) card.setTitle(title);
        String text = description != null || current == null ? description : current.description();
        saveCard(card, projectUuid, text, fields.entrySet().stream()
                .map(entry -> new CardFieldJson(entry.getKey(), entry.getValue())).toList(), true);
    }

    private Card requireCardForUpdate(UUID projectUuid, UUID cardUuid) {
        return cardRepository.findForUpdateByUuidAndProject_Uuid(cardUuid, projectUuid)
                .orElseThrow(() -> new ApiException(ApiInfo.CARD_NOT_FOUND));
    }

    private Card saveCard(Card card, UUID projectUuid, String description, List<CardFieldJson> fields,
                          boolean deferCommit) {
        card.setFileContent(description, fields);
        card.updateTimer();
        cardRepository.flush();
        fileManager.saveCard(card, card.getDescription(), card.getFieldValues(), deferCommit);
        cardContentCache.invalidate(new CardKey(projectUuid, card.getUuid()));
        return card;
    }

    private CardDTO toCardDTO(UUID projectUuid, Card card) {
        loadFileContent(projectUuid, card);

        return new CardDTO(
                card.getTitle(),
                card.getUuid(),
                card.getCardType().getUuid(),
                card.getDescription(),
                card.getFieldValues(),
                card.getCreatedAt(),
                card.getUpdatedAt()
        );
    }


    private void loadFileContent(UUID projectUuid, Card card) {
        CardKey key = new CardKey(projectUuid, card.getUuid());
        cardContentCache
                .get(key, k -> fileManager.loadCardJson(k.projectUuid(), k.cardUuid()))
                .ifPresent(data -> card.setFileContent(data.description(), data.fields()));
    }

    private record CardKey(UUID projectUuid, UUID cardUuid) {}
}
