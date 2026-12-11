package fr.mrqsdf.modrelisbackend.dto.page;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.UUID;

public record MovePageDTO(@JsonProperty(required = true) UUID parentUuid) {}
