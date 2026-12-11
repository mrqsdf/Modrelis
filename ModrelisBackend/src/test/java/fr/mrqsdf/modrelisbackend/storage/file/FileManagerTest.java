package fr.mrqsdf.modrelisbackend.storage.file;

import fr.mrqsdf.modrelisbackend.entity.Card;
import fr.mrqsdf.modrelisbackend.entity.Page;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.storage.file.json.CardFieldJson;
import org.eclipse.jgit.api.Git;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class FileManagerTest {

    @TempDir
    Path storageDirectory;

    @Test
    void commitsDeletionOfAnAutosavedPageWithoutLeavingItQueued() throws Exception {
        var files = new FileManager(storageDirectory);
        var projectId = UUID.randomUUID();
        var pageId = UUID.randomUUID();
        Project project = mock(Project.class);
        Page page = mock(Page.class);
        when(project.getUuid()).thenReturn(projectId);
        when(page.getProject()).thenReturn(project);
        when(page.getUuid()).thenReturn(pageId);
        when(page.getTitle()).thenReturn("Page");
        when(page.getDescription()).thenReturn("First version", "Second version");
        files.savePage(page, false);
        files.savePage(page, true);
        files.deletePage(projectId, pageId);
        files.commitAutosaves();

        assertTrue(files.loadPageJson(projectId, pageId).isEmpty());
        try (var git = Git.open(storageDirectory.resolve(projectId.toString()).toFile())) {
            var history = git.log().call().iterator();
            assertEquals("Delete page-" + pageId + ".json", history.next().getFullMessage());
            assertEquals("Update page-" + pageId + ".json", history.next().getFullMessage());
            assertFalse(history.hasNext());
            assertTrue(git.status().call().isClean());
        }
    }

    @Test
    void autosavesWriteCanonicalFilesBeforeGroupingThemInOneGitCommit() throws Exception {
        var files = new FileManager(storageDirectory);
        var projectId = UUID.randomUUID();
        var cardId = UUID.randomUUID();
        Project project = mock(Project.class);
        Card card = mock(Card.class);
        when(project.getUuid()).thenReturn(projectId);
        when(project.getName()).thenReturn("Project");
        when(card.getUuid()).thenReturn(cardId);
        when(card.getProject()).thenReturn(project);
        when(card.getTitle()).thenReturn("Card");

        files.saveProject(project, "Initial");
        files.saveProject(project, "Edited project", true);
        files.saveCard(card, "Edited card", List.of(new CardFieldJson("Status", "Done")), true);
        assertEquals("Edited project", files.loadProjectJson(projectId).orElseThrow().description());
        assertEquals("Edited card", files.loadCardJson(projectId, cardId).orElseThrow().description());

        try (var git = Git.open(storageDirectory.resolve(projectId.toString()).toFile())) {
            var before = git.log().call().iterator();
            assertTrue(before.next().getFullMessage().startsWith("Update project-"));
            assertFalse(before.hasNext());
            files.commitAutosaves();
            files.commitAutosaves();
            var history = git.log().setMaxCount(3).call().iterator();
            assertEquals("Autosave", history.next().getFullMessage());
            assertTrue(history.next().getFullMessage().startsWith("Update project-"));
            assertFalse(history.hasNext());
            assertTrue(git.status().call().isClean());
        }
    }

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
