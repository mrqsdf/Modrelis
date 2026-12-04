package fr.mrqsdf.modrelisbackend.controller;

import fr.mrqsdf.modrelisbackend.dto.card.field.CardFieldDTO;
import fr.mrqsdf.modrelisbackend.dto.card.field.CreateFieldDTO;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.info.ApiResponse;
import fr.mrqsdf.modrelisbackend.entity.CardField;
import fr.mrqsdf.modrelisbackend.service.CardFieldService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/projects/{projectUuid}/card-type/{cardTypeUuid}/fields")
public class CardFieldController {

    private final CardFieldService cardFieldService;

    public CardFieldController(CardFieldService cardFieldService) {
        this.cardFieldService = cardFieldService;
    }

    @GetMapping()
    public ResponseEntity<List<CardFieldDTO>> getFields(@PathVariable UUID cardTypeUuid, @PathVariable UUID projectUuid) {
        return ResponseEntity.ok(cardFieldService.getFields(projectUuid, cardTypeUuid));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CardFieldDTO>> createCardField(@PathVariable UUID cardTypeUuid, @PathVariable UUID projectUuid, @Valid @RequestBody CreateFieldDTO request) {
        CardField field = cardFieldService.createField(
                request.field(),
                request.obligatory(),
                request.fieldType(),
                cardTypeUuid,
                projectUuid

        );

        CardFieldDTO data = new CardFieldDTO(
                field.getField(),
                field.getUuid(),
                field.isObligatory(),
                field.getType()
        );

        ApiInfo info = ApiInfo.CARD_FIELD_CREATED;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info, data));
    }

    @PostMapping("/{uuid}")
    public ResponseEntity<ApiResponse<CardFieldDTO>> updateCardField(@PathVariable UUID cardTypeUuid, @PathVariable UUID projectUuid, @PathVariable UUID uuid, @Valid @RequestBody CreateFieldDTO request) {
        CardField field = cardFieldService.updateCardField(uuid, cardTypeUuid, projectUuid, request);

        CardFieldDTO data = new CardFieldDTO(
                field.getField(),
                field.getUuid(),
                field.isObligatory(),
                field.getType()
        );

        ApiInfo info = ApiInfo.CARD_FIELD_UPDATED;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info, data));
    }

    @DeleteMapping("/{uuid}")
    public ResponseEntity<ApiResponse<Void>> removeCardField(@PathVariable UUID cardTypeUuid, @PathVariable UUID projectUuid, @PathVariable UUID uuid) {
        cardFieldService.removeCardField(uuid, cardTypeUuid, projectUuid);

        ApiInfo info = ApiInfo.CARD_FIELD_REMOVED;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info));
    }

}
