package fr.mrqsdf.modrelisbackend.storage.file;

import com.google.gson.JsonElement;
import com.google.gson.JsonParser;
import fr.mrqsdf.modrelisbackend.entity.User;
import fr.mrqsdf.modrelisbackend.repository.RoleRepository;
import fr.mrqsdf.modrelisbackend.repository.UserRepository;
import fr.mrqsdf.modrelisbackend.service.ProjectService;
import fr.mrqsdf.modrelisbackend.service.PageService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.net.CookieManager;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.WebSocket;
import java.nio.ByteBuffer;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

@EnabledIfEnvironmentVariable(named = "MODRELIS_TEST_SCHEMA", matches = "modrelis_test_[a-zA-Z0-9_]+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "database.schema=${MODRELIS_TEST_SCHEMA}",
        "spring.datasource.hikari.connection-init-sql=SET SESSION default_storage_engine=InnoDB",
        "modrelis.persistence.autosave-idle-delay=50ms",
        "modrelis.collaboration.allowed-origin=http://localhost:3000"
})
class ProjectAccessIntegrationTest {
    private static final String PASSWORD = "Integration-test-password";

    @TempDir
    static Path storageDirectory;

    @Value("${local.server.port}") int port;
    @Autowired UserRepository users;
    @Autowired RoleRepository roles;
    @Autowired PasswordEncoder passwords;
    @Autowired ProjectService projects;
    @Autowired PageService pages;
    @Autowired FileManager files;

    @Test
    void managesPageHierarchyWithProjectPermissionsAndPersistsCollaborativeChanges() throws Exception {
        List<User> accounts = new ArrayList<>();
        List<UUID> projectIds = new ArrayList<>();
        try {
            var admin = createUser(accounts, "ROLE_ADMIN");
            var member = createUser(accounts, null);
            var ownerClient = client();
            var memberClient = client();
            login(ownerClient, admin);
            login(memberClient, member);
            String first = createProject(ownerClient, projectIds, "Pages");
            String other = createProject(ownerClient, projectIds, "Other pages");
            var projectId = projectIds.getFirst();
            var root = createPage(ownerClient, first, "{\"title\":\"Root\",\"description\":\"Text\"}");
            var child = createPage(ownerClient, first, "{\"title\":\"Child\",\"parentUuid\":\"%s\"}".formatted(root));
            var foreign = createPage(ownerClient, other, "{\"title\":\"Other\"}");
            createPage(ownerClient, other, "{\"title\":\"Other child\",\"parentUuid\":\"%s\"}".formatted(foreign));
            String rootPath = first + "/pages/" + root;
            String childPath = first + "/pages/" + child;
            exchange(memberClient, "GET", rootPath, null, 403);
            grant(ownerClient, "/api/settings/projects/" + projectId + "/members/" + member.getUuid(),
                    "ROLE_PROJECT_READER");
            exchange(memberClient, "GET", rootPath, null, 200);
            exchange(memberClient, "PUT", rootPath, "{\"title\":\"Denied\"}", 403);

            exchange(ownerClient, "PATCH", rootPath + "/parent", "{\"parentUuid\":\"%s\"}".formatted(child), 409);
            exchange(ownerClient, "PATCH", childPath + "/parent", "{\"parentUuid\":\"%s\"}".formatted(foreign), 404);
            exchange(ownerClient, "PATCH", childPath + "/parent", "{}", 400);
            exchange(ownerClient, "DELETE", rootPath, null, 409);
            exchange(ownerClient, "PATCH", childPath + "/parent", "{\"parentUuid\":null}", 200);
            assertNull(pages.getPage(projectId, child).parentUuid());
            assertNull(files.loadPageJson(projectId, child).orElseThrow().parentUuid());
            exchange(ownerClient, "PATCH", childPath + "/parent", "{\"parentUuid\":\"%s\"}".formatted(root), 200);
            assertEquals(root, files.loadPageJson(projectId, child).orElseThrow().parentUuid());

            String socketPath = "/ws/pages/" + projectId + "/" + child;
            var readMode = new CompletableFuture<String>();
            var writeMode = new CompletableFuture<String>();
            var saved = new CompletableFuture<Void>();
            var reader = pageSocket(memberClient, socketPath, readMode, new CompletableFuture<>());
            try {
                var editor = pageSocket(ownerClient, socketPath, writeMode, saved);
                try {
                    assertEquals("read", readMode.get(10, TimeUnit.SECONDS));
                    assertEquals("write", writeMode.get(10, TimeUnit.SECONDS));
                    byte[] patch = HexFormat.of().parseHex("01010a0004010b6465736372697074696f6e06536f636b657400");
                    editor.sendBinary(ByteBuffer.wrap(patch), true).join();
                    saved.get(10, TimeUnit.SECONDS);
                    assertEquals("Socket", files.loadPageJson(projectId, child).orElseThrow().description());
                } finally {
                    editor.abort();
                }
            } finally {
                reader.abort();
            }

            pages.autosave(projectId, root, "Collaborative title", "Collaborative text", "Root", "Text");
            assertEquals("Collaborative text", files.loadPageJson(projectId, root).orElseThrow().description());
            assertEquals("Collaborative title", pages.getPage(projectId, root).title());
            exchange(ownerClient, "PUT", rootPath, "{\"title\":\"Updated\",\"description\":\"API text\"}", 200);
            exchange(ownerClient, "DELETE", childPath, null, 200);
            exchange(ownerClient, "GET", childPath, null, 404);
            exchange(ownerClient, "GET", first + "/pages", null, 200);
        } finally {
            for (UUID id : projectIds) projects.removeProject(id);
            users.deleteAll(accounts);
        }
    }

    private WebSocket pageSocket(HttpClient client, String path, CompletableFuture<String> mode,
                                  CompletableFuture<Void> saved) {
        return client.newWebSocketBuilder().header("Origin", "http://localhost:3000")
                .buildAsync(URI.create("ws://localhost:" + port + path), new WebSocket.Listener() {
                    @Override
                    public java.util.concurrent.CompletionStage<?> onText(WebSocket socket, CharSequence data, boolean last) {
                        if ("read".contentEquals(data) || "write".contentEquals(data)) mode.complete(data.toString());
                        if ("saved".contentEquals(data)) saved.complete(null);
                        return WebSocket.Listener.super.onText(socket, data, last);
                    }
                }).join();
    }

    private UUID createPage(HttpClient client, String projectPath, String body) throws Exception {
        var result = exchange(client, "POST", projectPath + "/pages", body, 201);
        return UUID.fromString(result.getAsJsonObject().getAsJsonObject("data").get("uuid").getAsString());
    }

    @Test
    void enforcesMembershipAndCurrentPermissionsForProjectsAndTheirResources() throws Exception {
        List<User> accounts = new ArrayList<>();
        List<UUID> projectIds = new ArrayList<>();
        try {
            var admin = createUser(accounts, "ROLE_ADMIN");
            var member = createUser(accounts, null);
            var adminClient = client();
            var memberClient = client();
            exchange(client(), "GET", "/api/projects", null, 401);
            login(adminClient, admin);
            login(memberClient, member);
            String first = createProject(adminClient, projectIds, "First project");
            String second = createProject(adminClient, projectIds, "Second project");

            var type = exchange(adminClient, "POST", first + "/card-type", "{\"title\":\"Bug\"}", 201);
            String typeId = type.getAsJsonObject().getAsJsonObject("data").get("uuid").getAsString();
            String typePath = first + "/card-type/" + typeId;
            var card = exchange(adminClient, "POST", first + "/cards",
                    "{\"title\":\"Example\",\"cardTypeUUID\":\"%s\"}".formatted(typeId), 201);
            String cardId = card.getAsJsonObject().getAsJsonObject("data").get("uuid").getAsString();
            String cardPath = first + "/cards/" + cardId;
            String membership = "/api/settings/projects/" + projectIds.getFirst() + "/members/" + member.getUuid();

            assertEquals(0, exchange(memberClient, "GET", "/api/projects", null, 200).getAsJsonArray().size());
            exchange(memberClient, "GET", cardPath, null, 403);
            exchange(memberClient, "POST", "/api/projects", "{\"name\":\"Denied\"}", 403);

            grant(adminClient, membership, "ROLE_PROJECT_READER");
            var visible = exchange(memberClient, "GET", "/api/projects", null, 200).getAsJsonArray();
            assertEquals(1, visible.size());
            assertEquals(projectIds.getFirst().toString(), visible.get(0).getAsJsonObject().get("uuid").getAsString());
            exchange(memberClient, "GET", second, null, 403);
            exchange(memberClient, "GET", cardPath, null, 200);
            exchange(memberClient, "GET", typePath + "/fields", null, 200);
            exchange(memberClient, "POST", first, "{\"description\":\"Denied\"}", 403);

            grant(adminClient, membership, "ROLE_PROJECT_EDITOR");
            exchange(memberClient, "POST", first, "{\"description\":\"Changed\"}", 200);
            exchange(memberClient, "POST", cardPath + "/update", "{\"title\":\"Changed\",\"fields\":[]}", 200);
            exchange(memberClient, "DELETE", first, null, 403);
            exchange(adminClient, "DELETE", membership, null, 204);
            exchange(memberClient, "GET", typePath, null, 403);
        } finally {
            for (UUID id : projectIds) projects.removeProject(id);
            users.deleteAll(accounts);
        }
    }

    private User createUser(List<User> accounts, String globalRole) {
        String key = UUID.randomUUID().toString();
        var user = new User(key, key + "@example.test", passwords.encode(PASSWORD));
        if (globalRole != null) user.setRole(roles.findByNameAndAdminRole(globalRole, true).orElseThrow());
        var saved = users.save(user);
        accounts.add(saved);
        return saved;
    }

    private String createProject(HttpClient client, List<UUID> ids, String name) throws Exception {
        var data = exchange(client, "POST", "/api/projects", "{\"name\":\"%s\"}".formatted(name), 201);
        var id = UUID.fromString(data.getAsJsonObject().getAsJsonObject("data").get("uuid").getAsString());
        ids.add(id);
        return "/api/projects/" + id;
    }

    private void grant(HttpClient client, String path, String roleName) throws Exception {
        UUID id = roles.findByNameAndAdminRole(roleName, false).orElseThrow().getUuid();
        exchange(client, "PUT", path, "{\"roleId\":\"%s\"}".formatted(id), 200);
    }

    private void login(HttpClient client, User user) throws Exception {
        exchange(client, "POST", "/api/logging/login",
                "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(user.getMail(), PASSWORD), 200);
    }

    private HttpClient client() {
        return HttpClient.newBuilder().cookieHandler(new CookieManager()).build();
    }

    private JsonElement exchange(HttpClient client, String method, String path, String body, int expected) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        if (!"GET".equals(method)) {
            var token = exchange(client, "GET", "/api/logging/csrf", null, 200).getAsJsonObject();
            request.header(token.get("headerName").getAsString(), token.get("token").getAsString());
        }
        var publisher = body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body);
        if (body != null) request.header("Content-Type", "application/json");
        var response = client.send(request.method(method, publisher).build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(expected, response.statusCode(), method + " " + path + " " + response.body());
        return response.body().isEmpty() ? null : JsonParser.parseString(response.body());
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
