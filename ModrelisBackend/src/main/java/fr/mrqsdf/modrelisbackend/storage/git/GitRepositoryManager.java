package fr.mrqsdf.modrelisbackend.storage.git;

import org.eclipse.jgit.api.Git;
import org.eclipse.jgit.api.errors.GitAPIException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public final class GitRepositoryManager implements AutoCloseable {

    private final Path directory;
    private final Git git;

    public GitRepositoryManager(Path directory)
            throws IOException, GitAPIException {

        this.directory = directory.toAbsolutePath().normalize();

        Files.createDirectories(this.directory);

        if (Files.exists(this.directory.resolve(".git"))) {

            this.git = Git.open(this.directory.toFile());

        } else {

            this.git = Git.init()
                    .setDirectory(this.directory.toFile())
                    .setInitialBranch("main")
                    .call();
        }
    }

    public Git getGit() {
        return git;
    }

    public Path getDirectory() {
        return directory;
    }

    @Override
    public void close() {
        git.close();
    }
}