package fr.mrqsdf.modrelisbackend.storage.file.json;

import java.util.List;

public record CardJson(String description, String title, List<CardFieldJson> fields) {
}
