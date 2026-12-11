package fr.mrqsdf.modrelisbackend.storage.file.json;

import java.util.UUID;

public record PageJson(String description, String title, UUID parentUuid) {}
