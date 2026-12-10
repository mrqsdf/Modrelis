package fr.mrqsdf.modrelisbackend.storage.file;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.reflect.TypeToken;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.entity.Card;
import fr.mrqsdf.modrelisbackend.entity.CardType;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.storage.file.json.*;
import fr.mrqsdf.modrelisbackend.storage.git.GitRepositoryManager;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.File;
import java.lang.reflect.Type;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class FileManager {

    public static final String FILES_DIRECTORY = "storages/projects/";
    private static final Gson gson = new GsonBuilder()
            .setPrettyPrinting()
            .create();

    private final Path storageDirectory;

    public FileManager() {
        this(Path.of(FILES_DIRECTORY));
    }

    FileManager(Path storageDirectory) {
        this.storageDirectory = storageDirectory;
    }

    public void saveProject(Project project, String description) {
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
                projectPath
        );
    }


    public void saveCardType(CardType cardType, String description) {
        UUID cardTypeUuid = cardType.getUuid();
        Path path = projectDirectory(cardType.getProject().getUuid())
                .resolve("cardtypes").resolve(fileName("cardtype", cardTypeUuid));
        saveJsonFile(new JsonFile<>(cardTypeUuid, new CardTypeJson(description)), path, ApiInfo.CARD_TYPE_SAVE_ERROR, projectDirectory(cardType.getProject().getUuid()));
    }

    public void saveCard(Card card, String description, List<CardFieldJson> fields) {
        UUID cardUuid = card.getUuid();
        Path path = projectDirectory(card.getProject().getUuid())
                .resolve("cards").resolve(fileName("card", cardUuid));
        saveJsonFile(new JsonFile<>(cardUuid, new CardJson(description, card.getTitle(), fields)),
                path, ApiInfo.CARD_SAVE_ERROR, projectDirectory(card.getProject().getUuid()));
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

    private Path projectDirectory(UUID projectUuid) {
        return storageDirectory.resolve(projectUuid.toString());
    }

    private static String fileName(String prefix, UUID uuid) {
        return prefix + "-" + uuid + ".json";
    }

    private static void saveJsonFile(JsonFile<?> jsonFile, Path file, ApiInfo info, Path projectPath) {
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

                try(GitRepositoryManager manager = new GitRepositoryManager(projectPath)) {
                    manager.addAndCommitFile(target, "Update " + target.getFileName());
                }


            } finally {
                Files.deleteIfExists(temporaryFile);
            }
        } catch (Exception e) {
            e.printStackTrace();
            throw new ApiException(info);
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
