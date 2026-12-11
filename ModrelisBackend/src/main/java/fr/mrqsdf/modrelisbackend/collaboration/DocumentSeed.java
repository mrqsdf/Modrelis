package fr.mrqsdf.modrelisbackend.collaboration;

import java.util.Map;
import java.util.UUID;

public record DocumentSeed(String description, Map<String, String> values, UUID cardTypeId) {}
