package fr.mrqsdf.modrelisbackend.storage.file;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.reflect.TypeToken;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.entity.Card;
import fr.mrqsdf.modrelisbackend.entity.CardType;
import fr.mrqsdf.modrelisbackend.entity.Page;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.storage.file.json.*;
import fr.mrqsdf.modrelisbackend.storage.git.GitRepositoryManager;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.File;
import java.lang.reflect.Type;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
public class FileManager {

    public static final String FILES_DIRECTORY = "storages/projects/";
    private static final Logger LOG = LoggerFactory.getLogger(FileManager.class);
    private static final Gson gson = new GsonBuilder()
            .setPrettyPrinting()
            .create();

    private final Path storageDirectory;
    private final Map<Path, Set<Path>> pendingCommits = new HashMap<>();

    public FileManager() {
        this(Path.of(FILES_DIRECTORY));
    }

    FileManager(Path storageDirectory) {
        this.storageDirectory = storageDirectory;
    }

    public void saveProject(Project project, String description) {
        saveProject(project, description, false);
    }

    public void saveProject(Project project, String description, boolean deferCommit) {
        UUID projectUuid = project.getUuid();

        Path projectPath = projectDirectory(projectUuid);
        Path jsonPath = projectPath.resolve(fileName("project", projectUuid));

        ProjectJson data = new ProjectJson(
                description,
                project.getName(),
                projectUuid.toString()
        );

        saveJsonFile(
                new JsonFile<>(projectUuid, data),
                jsonPath,
                ApiInfo.PROJECT_SAVE_ERROR,
                projectPath,
                deferCommit
        );
    }


    public void saveCardType(CardType cardType, String description) {
        saveCardType(cardType, description, false);
    }

    public void saveCardType(CardType cardType, String description, boolean deferCommit) {
        UUID cardTypeUuid = cardType.getUuid();
        Path path = projectDirectory(cardType.getProject().getUuid())
                .resolve("cardtypes").resolve(fileName("cardtype", cardTypeUuid));
        saveJsonFile(new JsonFile<>(cardTypeUuid, new CardTypeJson(description)), path,
                ApiInfo.CARD_TYPE_SAVE_ERROR, projectDirectory(cardType.getProject().getUuid()), deferCommit);
    }

    public void saveCard(Card card, String description, List<CardFieldJson> fields) {
        saveCard(card, description, fields, false);
    }

    public void saveCard(Card card, String description, List<CardFieldJson> fields, boolean deferCommit) {
        UUID cardUuid = card.getUuid();
        Path path = projectDirectory(card.getProject().getUuid())
                .resolve("cards").resolve(fileName("card", cardUuid));
        saveJsonFile(new JsonFile<>(cardUuid, new CardJson(description, card.getTitle(), fields)),
                path, ApiInfo.CARD_SAVE_ERROR, projectDirectory(card.getProject().getUuid()), deferCommit);
    }

    public JsonFile<ProjectJson> loadProjectJson(File file) {
        return loadJsonFile(file, new TypeToken<JsonFile<ProjectJson>>() {}.getType(), ApiInfo.PROJECT_LOAD_ERROR);
    }

    public Optional<ProjectJson> loadProjectJson(UUID projectUuid) {
        Path path = projectDirectory(projectUuid).resolve(fileName("project", projectUuid));

        if (Files.notExists(path)) {
            return Optional.empty();
        }

        JsonFile<ProjectJson> jsonFile = loadProjectJson(path.toFile());
        if (jsonFile == null || jsonFile.data() == null) {
            throw new ApiException(ApiInfo.PROJECT_LOAD_ERROR);
        }

        return Optional.of(jsonFile.data());
    }

    public JsonFile<CardTypeJson> loadCardTypeJson(File file) {
        return loadJsonFile(file, new TypeToken<JsonFile<CardTypeJson>>() {}.getType(), ApiInfo.CARD_TYPE_LOAD_ERROR);
    }

    public Optional<CardTypeJson> loadCardTypeJson(UUID projectUuid, UUID cardTypeUuid) {
        Path path = projectDirectory(projectUuid)
                .resolve("cardtypes").resolve(fileName("cardtype", cardTypeUuid));

        if (Files.notExists(path)) {
            return Optional.empty();
        }

        JsonFile<CardTypeJson> jsonFile = loadCardTypeJson(path.toFile());
        if (jsonFile == null || jsonFile.data() == null) {
            throw new ApiException(ApiInfo.CARD_TYPE_LOAD_ERROR);
        }

        return Optional.of(jsonFile.data());
    }

    public JsonFile<CardJson> loadCardJson(File file) {
        return loadJsonFile(file, new TypeToken<JsonFile<CardJson>>() {}.getType(), ApiInfo.CARD_LOAD_ERROR);
    }

    public Optional<CardJson> loadCardJson(UUID projectUuid, UUID cardUuid) {
        Path path = projectDirectory(projectUuid)
                .resolve("cards").resolve(fileName("card", cardUuid));

        if (Files.notExists(path)) {
            return Optional.empty();
        }

        JsonFile<CardJson> jsonFile = loadCardJson(path.toFile());
        if (jsonFile == null || jsonFile.data() == null) {
            throw new ApiException(ApiInfo.CARD_LOAD_ERROR);
        }

        return Optional.of(jsonFile.data());
    }

    public synchronized void savePage(Page page, boolean deferCommit) {
        UUID projectUuid = page.getProject().getUuid();
        UUID pageUuid = page.getUuid();
        UUID parentUuid = page.getParent() == null ? null : page.getParent().getUuid();
        Path target = pagePath(projectUuid, pageUuid).toAbsolutePath();
        Path projectPath = projectDirectory(projectUuid);
        saveJsonFile(new JsonFile<>(pageUuid, new PageJson(page.getDescription(), page.getTitle(), parentUuid)),
                target, ApiInfo.PAGE_SAVE_ERROR, projectPath, true);
        if (!deferCommit) commitPageChange(projectPath, target, "Update ");
    }

    public Optional<PageJson> loadPageJson(UUID projectUuid, UUID pageUuid) {
        Path path = pagePath(projectUuid, pageUuid);
        if (Files.notExists(path)) return Optional.empty();

        JsonFile<PageJson> json = loadJsonFile(path.toFile(), new TypeToken<JsonFile<PageJson>>() {}.getType(),
                ApiInfo.PAGE_LOAD_ERROR);
        if (json == null || json.data() == null) throw new ApiException(ApiInfo.PAGE_LOAD_ERROR);
        return Optional.of(json.data());
    }

    public synchronized void deletePage(UUID projectUuid, UUID pageUuid) {
        Path target = pagePath(projectUuid, pageUuid).toAbsolutePath();
        Path projectPath = projectDirectory(projectUuid);
        try {
            Files.deleteIfExists(target);
        } catch (java.io.IOException e) {
            LOG.warn("Impossible de supprimer le fichier {}", target, e);
            throw new ApiException(ApiInfo.PAGE_DELETE_ERROR);
        }

        commitPageChange(projectPath, target, "Delete ");
    }

    private void commitPageChange(Path projectPath, Path target, String operation) {
        try (var manager = new GitRepositoryManager(projectPath)) {
            manager.addAndCommitFile(target, operation + target.getFileName());
            Set<Path> pending = pendingCommits.get(projectPath);
            if (pending != null) {
                pending.remove(target);
                if (pending.isEmpty()) pendingCommits.remove(projectPath);
            }
        } catch (Exception e) {
            pendingCommits.computeIfAbsent(projectPath, ignored -> new LinkedHashSet<>()).add(target);
            LOG.warn("Le changement du fichier {} sera versionné au prochain lot", target, e);
        }
    }

    private Path pagePath(UUID projectUuid, UUID pageUuid) {
        return projectDirectory(projectUuid).resolve("pages").resolve(fileName("page", pageUuid));
    }

    private Path projectDirectory(UUID projectUuid) {
        return storageDirectory.resolve(projectUuid.toString());
    }

    private static String fileName(String prefix, UUID uuid) {
        return prefix + "-" + uuid + ".json";
    }

    private synchronized void saveJsonFile(JsonFile<?> jsonFile, Path file, ApiInfo info,
                                           Path projectPath, boolean deferCommit) {
        Path target = file.toAbsolutePath();

        try {
            Files.createDirectories(target.getParent());
            Path temporaryFile = Files.createTempFile(target.getParent(), "modrelis-", ".tmp");

            try {
                try (var writer = Files.newBufferedWriter(temporaryFile, StandardCharsets.UTF_8)) {
                    gson.toJson(jsonFile, writer);
                }

                Files.move(
                        temporaryFile,
                        target,
                        StandardCopyOption.ATOMIC_MOVE,
                        StandardCopyOption.REPLACE_EXISTING
                );

                if (deferCommit) {
                    pendingCommits.computeIfAbsent(projectPath, ignored -> new LinkedHashSet<>()).add(target);
                } else {
                    try (GitRepositoryManager manager = new GitRepositoryManager(projectPath)) {
                        manager.addAndCommitFile(target, "Update " + target.getFileName());
                    }
                }


            } finally {
                Files.deleteIfExists(temporaryFile);
            }
        } catch (Exception e) {
            e.printStackTrace();
            throw new ApiException(info);
        }
    }

    @PreDestroy
    @Scheduled(fixedDelayString = "${modrelis.persistence.git-commit-interval:5m}")
    synchronized void commitAutosaves() {
        var projects = pendingCommits.entrySet().iterator();
        while (projects.hasNext()) {
            var project = projects.next();
            try (var manager = new GitRepositoryManager(project.getKey())) {
                manager.addAndCommitFiles(new ArrayList<>(project.getValue()), "Autosave");
                projects.remove();
            } catch (Exception e) {
                LOG.warn("Impossible de versionner les sauvegardes du projet {}", project.getKey(), e);
            }
        }
    }

    private static <T> JsonFile<T> loadJsonFile(File file, Type type, ApiInfo info) {
        if (!file.exists()) {
            throw new ApiException(ApiInfo.FILE_NOT_FOUND);
        }
        try (BufferedReader fileReader = Files.newBufferedReader(file.toPath(), StandardCharsets.UTF_8)) {
            return gson.fromJson(fileReader, type);
        } catch (Exception e) {
            e.printStackTrace();
            throw new ApiException(info);
        }
    }

}
