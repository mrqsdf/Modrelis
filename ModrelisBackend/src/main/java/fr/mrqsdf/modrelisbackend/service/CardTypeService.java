package fr.mrqsdf.modrelisbackend.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.card.type.CardTypeDTO;
import fr.mrqsdf.modrelisbackend.entity.CardType;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.repository.CardTypeRepository;
import fr.mrqsdf.modrelisbackend.repository.ProjectRepository;
import fr.mrqsdf.modrelisbackend.storage.file.FileManager;
import fr.mrqsdf.modrelisbackend.storage.file.json.CardTypeJson;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class CardTypeService {

    private final FileManager fileManager;
    private CardTypeRepository cardTypeRepository;
    private final ProjectRepository projectRepository;
    private final Cache<CardTypeKey, Optional<CardTypeJson>> cardTypeContentCache = Caffeine.newBuilder()
            .maximumSize(1_000)
            .expireAfterWrite(Duration.ofMinutes(5))
            .build();


    public CardTypeService(CardTypeRepository cardTypeRepository, ProjectRepository projectRepository, FileManager fileManager) {
        this.cardTypeRepository = cardTypeRepository;
        this.projectRepository = projectRepository;
        this.fileManager = fileManager;
    }

    @Transactional(readOnly = true)
    public List<CardTypeDTO> getCardTypes(UUID projectUuid) {
        return cardTypeRepository.findAllByProject_Uuid(projectUuid)
                .stream()
                .map(this::toCardTypeDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public CardTypeDTO getCardType(UUID projectUuid, UUID carTypeUuid) {
        return cardTypeRepository.findByUuidAndProject_Uuid(carTypeUuid, projectUuid)
                .map(this::toCardTypeDTO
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


        CardType savedCardType = cardTypeRepository.saveAndFlush(cardType);
        fileManager.saveCardType(savedCardType, "");
        savedCardType.setFileContent("");
        return savedCardType;
    }

    @Transactional
    public CardType updateCardType(
            String title,
            String description,
            UUID projectUuid,
            UUID cardTypeUuid
    ) {
        return updateCardType(title, description, projectUuid, cardTypeUuid, false);
    }

    @Transactional
    public void autosave(UUID projectUuid, UUID cardTypeUuid, String title, String description) {
        updateCardType(title, description, projectUuid, cardTypeUuid, true);
    }

    private CardType updateCardType(String title, String description, UUID projectUuid, UUID cardTypeUuid,
                                    boolean deferCommit) {
        projectRepository.findById(projectUuid)
                .orElseThrow(() ->
                        new ApiException(ApiInfo.PROJECT_NOT_FOUND)
                );

        CardType cardType = cardTypeRepository.findForUpdateByUuid(cardTypeUuid)
                .orElseThrow(() ->
                        new ApiException(ApiInfo.CARD_TYPE_NOT_FOUND)
                );

        if (!cardType.getProject().getUuid().equals(projectUuid)) {
            throw new ApiException(
                    ApiInfo.CARD_TYPE_WRONG_PROJECT
            );
        }

        if (title != null) cardType.setTitle(title);
        if (deferCommit && description == null) {
            description = fileManager.loadCardTypeJson(projectUuid, cardTypeUuid)
                    .map(CardTypeJson::description).orElse(null);
        }
        cardType.updateTimer();
        cardTypeRepository.flush();
        fileManager.saveCardType(cardType, description, deferCommit);
        cardTypeContentCache.invalidate(new CardTypeKey(projectUuid, cardTypeUuid));
        cardType.setFileContent(description);
        return cardType;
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

    private CardTypeDTO toCardTypeDTO(CardType cardType) {
        CardTypeKey key = new CardTypeKey(cardType.getProject().getUuid(), cardType.getUuid());
        cardTypeContentCache
                .get(key, k -> fileManager.loadCardTypeJson(k.projectUuid(), k.cardTypeUuid()))
                .ifPresent(data -> cardType.setFileContent(data.description()));
        return new CardTypeDTO(
                cardType.getTitle(),
                cardType.getUuid(),
                cardType.getDescription(),
                cardType.getCreatedAt(),
                cardType.getUpdatedAt()
        );
    }

    private record CardTypeKey(UUID projectUuid, UUID cardTypeUuid) {}


}
