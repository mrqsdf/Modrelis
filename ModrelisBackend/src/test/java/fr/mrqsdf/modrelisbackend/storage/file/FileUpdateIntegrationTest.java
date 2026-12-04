package fr.mrqsdf.modrelisbackend.storage.file;

import fr.mrqsdf.modrelisbackend.dto.card.card.UpdateCardDTO;
import fr.mrqsdf.modrelisbackend.service.CardService;
import fr.mrqsdf.modrelisbackend.service.CardTypeService;
import fr.mrqsdf.modrelisbackend.service.ProjectService;
import fr.mrqsdf.modrelisbackend.storage.file.json.CardFieldJson;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@EnabledIfEnvironmentVariable(named = "MODRELIS_TEST_SCHEMA", matches = "modrelis_test_[a-zA-Z0-9_]+")
@SpringBootTest(properties = {
        "database.schema=${MODRELIS_TEST_SCHEMA}",
        "spring.datasource.hikari.connection-init-sql=SET SESSION default_storage_engine=InnoDB"
})
class FileUpdateIntegrationTest {

    @TempDir
    static Path storageDirectory;

    @Autowired ProjectService projectService;
    @Autowired CardTypeService cardTypeService;
    @Autowired CardService cardService;
    @Autowired FileManager fileManager;

    @Test
    void updatesReplaceTheCanonicalFilesAndRefreshCachedContent() throws Exception {
        var project = projectService.registerNewProject("File update integration test");
        var projectUuid = project.getUuid();
        try {
            projectService.getProject(projectUuid);
            projectService.updateProject(projectUuid, "Description du projet");
            assertEquals("Description du projet", projectService.getProject(projectUuid).description());
            assertEquals("Description du projet",
                    fileManager.loadProjectJson(projectUuid).orElseThrow().description());

            var type = cardTypeService.createCardType("Initial type", projectUuid);
            var typeUuid = type.getUuid();
            cardTypeService.getCardType(projectUuid, typeUuid);
            cardTypeService.updateCardType("Updated type", "Description du type", projectUuid, typeUuid);
            assertEquals("Description du type", cardTypeService.getCardType(projectUuid, typeUuid).description());
            assertEquals("Description du type", fileManager.loadCardTypeJson(
                    projectUuid, typeUuid).orElseThrow().description());

            var cardUuid = cardService.createCard("Initial card", typeUuid, projectUuid).getUuid();
            var fields = List.of(new CardFieldJson("priority", "high"));
            cardService.updateCard(projectUuid, new UpdateCardDTO("First title", "First description", List.of()), cardUuid);
            assertEquals("First title", cardService.getCard(projectUuid, cardUuid).title());
            cardService.updateCard(projectUuid, new UpdateCardDTO("Second title", "Second description", fields), cardUuid);

            var visible = cardService.getCard(projectUuid, cardUuid);
            assertEquals("Second title", visible.title());
            assertEquals("Second description", visible.description());
            assertEquals(fields, visible.fieldValues());
            var cardsDirectory = storageDirectory.resolve(projectUuid.toString()).resolve("cards");
            var projectDirectory = storageDirectory.resolve(projectUuid.toString());
            assertTrue(Files.isRegularFile(projectDirectory.resolve("project-" + projectUuid + ".json")));
            assertTrue(Files.isRegularFile(projectDirectory.resolve("cardtypes").resolve("cardtype-" + typeUuid + ".json")));
            try (var files = Files.list(cardsDirectory)) {
                assertEquals(List.of("card-" + cardUuid + ".json"),
                        files.map(path -> path.getFileName().toString()).toList());
            }
        } finally {
            projectService.removeProject(projectUuid);
        }
    }

    @TestConfiguration
    static class StorageConfiguration {
        @Bean
        @Primary
        FileManager temporaryFileManager() {
            return new FileManager(storageDirectory);
        }
    }
}
