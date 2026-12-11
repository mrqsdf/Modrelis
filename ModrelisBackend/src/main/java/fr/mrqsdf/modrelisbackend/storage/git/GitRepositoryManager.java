package fr.mrqsdf.modrelisbackend.storage.git;

import org.eclipse.jgit.api.Git;
import org.eclipse.jgit.api.errors.GitAPIException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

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

    public void addAndCommitFile(Path target, String message) throws GitAPIException {
        addAndCommitFiles(List.of(target), message);
    }

    public void addAndCommitFiles(List<Path> targets, String message) throws GitAPIException {
        List<String> gitPaths = targets.stream()
                .map(this::toGitPath)
                .distinct()
                .toList();

        if (gitPaths.isEmpty()) {
            return;
        }

        var status = git.status();
        var commit = git.commit()
                .setMessage(message)
                .setAuthor("Modrelis", "modrelis@localhost")
                .setCommitter("Modrelis", "modrelis@localhost");

        var files = gitPaths.stream().filter(path -> Files.isRegularFile(directory.resolve(path))).toList();
        var deletions = gitPaths.stream().filter(path -> Files.notExists(directory.resolve(path))).toList();
        stage(files, false);
        stage(deletions, true);

        for (String gitPath : gitPaths) {
            status.addPath(gitPath);
        }

        var selectedStatus = status.call();
        var changed = new java.util.HashSet<>(selectedStatus.getAdded());
        changed.addAll(selectedStatus.getChanged());
        changed.addAll(selectedStatus.getRemoved());
        if (changed.isEmpty()) return;

        gitPaths.stream().filter(changed::contains).forEach(commit::setOnly);
        commit.call();
    }

    private void stage(List<String> paths, boolean update) throws GitAPIException {
        if (paths.isEmpty()) return;
        var add = git.add().setUpdate(update);
        paths.forEach(add::addFilepattern);
        add.call();
    }

    private String toGitPath(Path target) {
        Path absoluteTarget = target.toAbsolutePath().normalize();

        if (!absoluteTarget.startsWith(directory) || absoluteTarget.equals(directory)
                || (!Files.notExists(absoluteTarget) && !Files.isRegularFile(absoluteTarget))) {
            throw new IllegalArgumentException(
                    "Le chemin doit désigner un fichier du dépôt : " + absoluteTarget
            );
        }

        return directory.relativize(absoluteTarget)
                .toString()
                .replace('\\', '/');
    }
}
