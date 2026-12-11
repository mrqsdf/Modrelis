package fr.mrqsdf.modrelisbackend.collaboration;

import java.util.UUID;

public record DocumentKey(Kind kind, UUID projectId, UUID entityId) {
    static DocumentKey fromPath(String path) {
        String[] parts = path.split("/");
        if (parts.length == 4 && parts[2].equals("projects")) {
            var projectId = UUID.fromString(parts[3]);
            return new DocumentKey(Kind.PROJECT, projectId, projectId);
        }
        if (parts.length == 5) {
            Kind kind = switch (parts[2]) {
                case "cards" -> Kind.CARD;
                case "card-types" -> Kind.CARD_TYPE;
                case "pages" -> Kind.PAGE;
                default -> throw new IllegalArgumentException();
            };
            return new DocumentKey(kind, UUID.fromString(parts[3]), UUID.fromString(parts[4]));
        }
        throw new IllegalArgumentException();
    }
}
