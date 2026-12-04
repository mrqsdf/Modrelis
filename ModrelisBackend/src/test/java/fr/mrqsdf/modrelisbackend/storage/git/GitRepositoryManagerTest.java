package fr.mrqsdf.modrelisbackend.storage.git;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GitRepositoryManagerTest {

    @TempDir
    Path directory;

    @Test
    void createsAndReopensALocalRepository() throws Exception {
        String commitId;
        try (var repository = new GitRepositoryManager(directory)) {
            var git = repository.getGit();
            assertEquals("main", git.getRepository().getBranch());
            Files.writeString(directory.resolve("revision.json"), "{\"description\":\"Local revision\"}");
            git.add().addFilepattern("revision.json").call();
            commitId = git.commit()
                    .setMessage("Save local revision")
                    .setAuthor("Modrelis test", "test@localhost")
                    .setCommitter("Modrelis test", "test@localhost")
                    .call().getName();
        }

        try (var repository = new GitRepositoryManager(directory)) {
            var git = repository.getGit();
            assertEquals(commitId, git.log().call().iterator().next().getName());
            assertTrue(git.remoteList().call().isEmpty());
        }
    }
}
