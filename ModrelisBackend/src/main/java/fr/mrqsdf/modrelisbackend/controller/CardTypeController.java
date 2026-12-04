package fr.mrqsdf.modrelisbackend.controller;

import fr.mrqsdf.modrelisbackend.dto.card.type.CardTypeDTO;
import fr.mrqsdf.modrelisbackend.dto.card.type.CreateCardTypeDTO;
import fr.mrqsdf.modrelisbackend.dto.card.type.UpdateCardTypeDTO;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.info.ApiResponse;
import fr.mrqsdf.modrelisbackend.dto.info.Info;
import fr.mrqsdf.modrelisbackend.entity.CardType;
import fr.mrqsdf.modrelisbackend.service.CardTypeService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/projects")
public class CardTypeController {

    private final CardTypeService cardTypeService;

    public CardTypeController(CardTypeService cardTypeService) {
        this.cardTypeService = cardTypeService;
    }

    @GetMapping("/{projectUuid}/card-type")
    public ResponseEntity<List<CardTypeDTO>> getCardsWithType(@PathVariable UUID projectUuid){
        List<CardTypeDTO> cardDTOS = cardTypeService.getCardTypes(projectUuid);
        return ResponseEntity.ok(cardDTOS);
    }

    @GetMapping("/{projectUuid}/card-type/{cardTypeUuid}")
    public ResponseEntity<CardTypeDTO> getCardType(@PathVariable UUID projectUuid, @PathVariable UUID cardTypeUuid){
        return ResponseEntity.ok(cardTypeService.getCardType(projectUuid, cardTypeUuid));
    }

    @PostMapping("/{projectUuid}/card-type")
    public ResponseEntity<ApiResponse<CardTypeDTO>> createCardType(@PathVariable UUID projectUuid, @Valid @RequestBody CreateCardTypeDTO request){
        CardType cardType = cardTypeService.createCardType(request.title(),projectUuid);

        CardTypeDTO data = new CardTypeDTO(
                cardType.getTitle(),
                cardType.getUuid(),
                cardType.getDescription(),
                cardType.getCreatedAt(),
                cardType.getUpdatedAt()
        );

        ApiInfo info = ApiInfo.CARD_TYPE_CREATED;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info, data));
    }

    @PostMapping("/{projectUuid}/card-type/{cardTypeUuid}")
    public ResponseEntity<ApiResponse<CardTypeDTO>> updateCardType(@PathVariable UUID projectUuid, @PathVariable UUID cardTypeUuid, @Valid @RequestBody UpdateCardTypeDTO request){
        CardType cardType = cardTypeService.updateCardType( request.title(), request.description(), projectUuid, cardTypeUuid);

        CardTypeDTO data = new CardTypeDTO(
                cardType.getTitle(),
                cardType.getUuid(),
                cardType.getDescription(),
                cardType.getCreatedAt(),
                cardType.getUpdatedAt()
        );

        ApiInfo info = ApiInfo.CARD_TYPE_UPDATED;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info, data));
    }

    @DeleteMapping("/{projectUuid}/card-type/{cardTypeUuid}")
    public ResponseEntity<Info> removeCard(@PathVariable("projectUuid") UUID projectUuid, @PathVariable UUID cardTypeUuid){
        cardTypeService.removeCardType(projectUuid, cardTypeUuid);

        ApiInfo info = ApiInfo.CARD_TYPE_REMOVED;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info));
    }



}
