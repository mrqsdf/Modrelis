package fr.mrqsdf.modrelisbackend.collaboration;

import fr.mrqsdf.modrelisbackend.configuration.ProjectAccess;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;

public enum Kind {
    PROJECT(ProjectAccess.READ_PROJECT, "permission.project.update_project.name", 0, ApiInfo.PROJECT_NOT_FOUND),
    CARD_TYPE("permission.card.read_card_type.name", "permission.card.update_card_type.name", 150, ApiInfo.CARD_TYPE_NOT_FOUND),
    CARD("permission.card.read_card.name", "permission.card.update_card.name", 255, ApiInfo.CARD_NOT_FOUND),
    PAGE("permission.page.read_page.name", "permission.page.update_page.name", 255, ApiInfo.PAGE_NOT_FOUND);

    protected final String read;
    protected final String write;
    protected final int titleLimit;
    protected final ApiInfo missing;

    Kind(String read, String write, int titleLimit, ApiInfo missing) {
        this.read = read;
        this.write = write;
        this.titleLimit = titleLimit;
        this.missing = missing;
    }
}
