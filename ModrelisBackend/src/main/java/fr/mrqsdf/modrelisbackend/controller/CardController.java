package fr.mrqsdf.modrelisbackend.controller;

import fr.mrqsdf.modrelisbackend.dto.card.card.CardDTO;
import fr.mrqsdf.modrelisbackend.dto.card.card.CreateCardDTO;
import fr.mrqsdf.modrelisbackend.dto.card.card.UpdateCardDTO;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.info.ApiResponse;
import fr.mrqsdf.modrelisbackend.entity.Card;
import fr.mrqsdf.modrelisbackend.service.CardService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/projects")
public class CardController {

    private final CardService cardService;

    public CardController(CardService cardService) {
        this.cardService = cardService;
    }

    @GetMapping("/{projectUuid}/cards")
    public ResponseEntity<List<CardDTO>> getCards(
            @PathVariable UUID projectUuid,
            @RequestParam(required = false) UUID cardTypeUuid
    ) {
        List<CardDTO> cards;

        if (cardTypeUuid == null) {
            cards = cardService.getCards(projectUuid);
        } else {
            cards = cardService.getCardsByType(
                    projectUuid,
                    cardTypeUuid
            );
        }

        return ResponseEntity.ok(cards);
    }

    @GetMapping("/{projectUuid}/cards/{cardUuid}")
    public ResponseEntity<CardDTO> getCard(
            @PathVariable UUID projectUuid,
            @PathVariable UUID cardUuid
    ) {
        return ResponseEntity.ok(
                cardService.getCard(projectUuid, cardUuid)
        );
    }


    @PostMapping("/{projectUuid}/cards")
    public ResponseEntity<ApiResponse<CardDTO>> createCard(@PathVariable UUID projectUuid, @Valid @RequestBody CreateCardDTO request){
        Card card = cardService.createCard(
                request.title(),
                request.cardTypeUUID(),
                projectUuid
        );

        CardDTO data = new CardDTO(
                card.getTitle(),
                card.getUuid(),
                card.getCardType().getUuid(),
                card.getDescription(),
                card.getFieldValues(),
                card.getCreatedAt(),
                card.getUpdatedAt()
        );

        ApiInfo info = ApiInfo.CARD_CREATED;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info, data));
    }

    @PostMapping("/{projectUuid}/cards/{cardUuid}/move")
    public ResponseEntity<ApiResponse<CardDTO>> moveCard(
            @PathVariable UUID projectUuid,
            @PathVariable UUID cardUuid,
            @RequestParam UUID newCardTypeUuid
    ) {
        Card card = cardService.moveCard(projectUuid, cardUuid, newCardTypeUuid);
        CardDTO data = new CardDTO(
                card.getTitle(),
                card.getUuid(),
                card.getCardType().getUuid(),
                card.getDescription(),
                card.getFieldValues(),
                card.getCreatedAt(),
                card.getUpdatedAt()
        );
        ApiInfo info = ApiInfo.CARD_MOVED;
        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info, data));
    }

    @PostMapping("/{projectUuid}/cards/{cardUuid}/update")
    public ResponseEntity<ApiResponse<CardDTO>> updateCard(
            @PathVariable UUID projectUuid,
            @PathVariable UUID cardUuid,
            @Valid @RequestBody UpdateCardDTO updateCardDTO
            ) {
        Card card = cardService.updateCard(projectUuid, updateCardDTO, cardUuid);
        CardDTO data = new CardDTO(
                card.getTitle(),
                card.getUuid(),
                card.getCardType().getUuid(),
                card.getDescription(),
                card.getFieldValues(),
                card.getCreatedAt(),
                card.getUpdatedAt()
        );
        ApiInfo info = ApiInfo.CARD_UPDATED;
        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info, data));
    }

    @DeleteMapping("/{projectUuid}/cards/{cardUuid}")
    public ResponseEntity<ApiResponse<Void>> removeCard(
            @PathVariable UUID projectUuid,
            @PathVariable UUID cardUuid
    ) {
        cardService.removeCard(projectUuid, cardUuid);

        ApiInfo info = ApiInfo.CARD_REMOVED;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info));
    }


}
