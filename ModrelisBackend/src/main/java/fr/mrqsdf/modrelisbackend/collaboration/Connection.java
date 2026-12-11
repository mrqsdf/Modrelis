package fr.mrqsdf.modrelisbackend.collaboration;


import java.util.UUID;

public record Connection(DocumentKey key, UUID userId, Room room) {}



