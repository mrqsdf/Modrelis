package fr.mrqsdf.modrelisbackend.storage.file.json;

import java.util.UUID;

public record JsonFile<T>(
        UUID uuid,
        T data
) {
}
