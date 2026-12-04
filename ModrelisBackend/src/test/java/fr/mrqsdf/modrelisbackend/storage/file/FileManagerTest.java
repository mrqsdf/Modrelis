package fr.mrqsdf.modrelisbackend.storage.file;

import fr.mrqsdf.modrelisbackend.entity.Card;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.storage.file.json.CardFieldJson;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class FileManagerTest {

    @TempDir
    Path storageDirectory;

    @Test
    void writingACardTwiceReplacesItsCanonicalFile() throws IOException {
        FileManager fileManager = new FileManager(storageDirectory);
        UUID projectUuid = UUID.randomUUID();
        UUID cardUuid = UUID.randomUUID();
        Project project = mock(Project.class);
        Card card = mock(Card.class);
        when(project.getUuid()).thenReturn(projectUuid);
        when(card.getUuid()).thenReturn(cardUuid);
        when(card.getProject()).thenReturn(project);
        when(card.getTitle()).thenReturn("Ancien titre", "Nouveau titre");

        fileManager.saveCard(card, "Ancienne description", List.of());
        assertEquals("Ancienne description",
                fileManager.loadCardJson(projectUuid, cardUuid).orElseThrow().description());
        List<CardFieldJson> fields = List.of(new CardFieldJson("priorité", "élevée"));
        fileManager.saveCard(card, "Nouvelle description", fields);

        var current = fileManager.loadCardJson(projectUuid, cardUuid).orElseThrow();
        assertEquals("Nouveau titre", current.title());
        assertEquals("Nouvelle description", current.description());
        assertEquals(fields, current.fields());
        try (var files = Files.list(storageDirectory.resolve(projectUuid.toString()).resolve("cards"))) {
            assertEquals(List.of("card-" + cardUuid + ".json"),
                    files.map(path -> path.getFileName().toString()).toList());
        }
    }

    @Test
    void loadsAProjectOnlyOnceItsFileExists() {
        FileManager fileManager = new FileManager(storageDirectory);
        UUID projectUuid = UUID.randomUUID();
        assertTrue(fileManager.loadProjectJson(projectUuid).isEmpty());

        Project project = mock(Project.class);
        when(project.getUuid()).thenReturn(projectUuid);
        when(project.getName()).thenReturn("Project");
        fileManager.saveProject(project, "Description actuelle");

        assertEquals("Description actuelle", fileManager.loadProjectJson(projectUuid).orElseThrow().description());
    }
}
