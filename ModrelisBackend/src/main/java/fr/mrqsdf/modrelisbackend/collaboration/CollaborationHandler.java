package fr.mrqsdf.modrelisbackend.collaboration;

import fr.mrqsdf.modrelisbackend.configuration.ModrelisPrincipal;
import fr.mrqsdf.modrelisbackend.configuration.ProjectAccess;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.service.CardService;
import fr.mrqsdf.modrelisbackend.service.CardTypeService;
import fr.mrqsdf.modrelisbackend.service.ProjectService;
import fr.mrqsdf.modrelisbackend.service.PageService;
import fr.mrqsdf.modrelisbackend.service.PageContentChanged;
import fr.mrqsdf.modrelisbackend.service.CardFieldService;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.storage.PersistenceProperties;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.event.TransactionalEventListener;
import org.graalvm.polyglot.PolyglotException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.BinaryMessage;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.BinaryWebSocketHandler;
import org.springframework.web.socket.WebSocketMessage;

import java.io.IOException;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class CollaborationHandler extends BinaryWebSocketHandler {
    static final String CARD_PATH = "/ws/cards/{projectUuid}/{cardUuid}";
    static final String PROJECT_PATH = "/ws/projects/{projectUuid}";
    static final String CARD_TYPE_PATH = "/ws/card-types/{projectUuid}/{cardTypeUuid}";
    static final String PAGE_PATH = "/ws/pages/{projectUuid}/{pageUuid}";
    private static final Logger LOG = LoggerFactory.getLogger(CollaborationHandler.class);
    private static final String FIELD_PREFIX = "field:";
    private static final int MAX_PATCH_BYTES = 64 * 1024;

    private final CardService cards;
    private final CardTypeService types;
    private final ProjectService projects;
    private final PageService pages;
    private final ProjectAccess access;
    private final YjsRuntime yjs;
    private final PersistenceProperties timings;
    private final Map<DocumentKey, Room> rooms = new ConcurrentHashMap<>();
    private final Map<String, Connection> connections = new ConcurrentHashMap<>();

    public CollaborationHandler(CardService cards, CardTypeService types, ProjectService projects, PageService pages,
                                ProjectAccess access, YjsRuntime yjs, PersistenceProperties timings) {
        this.cards = cards;
        this.types = types;
        this.projects = projects;
        this.pages = pages;
        this.access = access;
        this.yjs = yjs;
        this.timings = timings;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws IOException {
        if (!(session.getPrincipal() instanceof Authentication authentication)
                || !(authentication.getPrincipal() instanceof ModrelisPrincipal user)
                || session.getUri() == null) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        DocumentKey key;
        try {
            key = DocumentKey.fromPath(session.getUri().getPath());
        } catch (IllegalArgumentException e) {
            session.close(CloseStatus.BAD_DATA);
            return;
        }

        UUID userId = user.getUserId();
        if (!access.allows(userId, key.projectId(), key.kind().read)) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }

        session.setBinaryMessageSizeLimit(MAX_PATCH_BYTES);
        try {
            var seed = loadDocument(key);
            while (session.isOpen()) {
                Room room = rooms.computeIfAbsent(key, ignored -> new Room(
                        yjs.create(seed.description(), seed.values(), key.kind().titleLimit), seed.cardTypeId()));
                synchronized (room) {
                    if (rooms.get(key) != room) continue;
                    boolean writable = access.allows(userId, key.projectId(), key.kind().write);
                    session.sendMessage(new TextMessage(writable ? "write" : "read"));
                    session.sendMessage(new BinaryMessage(room.snapshot.state()));
                    if (room.dirtySince != null) session.sendMessage(new TextMessage("pending"));
                    connections.put(session.getId(), new Connection(key, userId, room));
                    room.members.put(session, userId);
                    return;
                }
            }
        } catch (ApiException e) {
            session.close(CloseStatus.POLICY_VIOLATION);
        }
    }

    @Override
    protected void handleBinaryMessage(WebSocketSession session, BinaryMessage message)
            throws IOException {
        var connection = connections.get(session.getId());
        if (connection == null) return;

        if (message.getPayloadLength() > MAX_PATCH_BYTES) {
            session.close(CloseStatus.TOO_BIG_TO_PROCESS);
            return;
        }

        var payload = message.getPayload();
        byte[] patch = new byte[payload.remaining()];
        payload.get(patch);

        var room = connection.room();
        var key = connection.key();
        UUID projectId = key.projectId();

        synchronized (room) {
            if (rooms.get(key) != room || !access.allows(connection.userId(), projectId, key.kind().read)
                    || !access.allows(connection.userId(), projectId, key.kind().write)) {
                session.close(CloseStatus.POLICY_VIOLATION);
                return;
            }

            try {
                var next = yjs.apply(room.snapshot, patch, key.kind().titleLimit, key.kind() == Kind.CARD);
                if (!next.values().keySet().containsAll(room.snapshot.values().keySet())) {
                    session.close(CloseStatus.BAD_DATA);
                    return;
                }
                if (!sameContent(room.snapshot, next)) {
                    var now = Instant.now();
                    if (room.dirtySince == null) room.dirtySince = now;
                    room.lastEdit = now;
                }
                room.snapshot = next;
            } catch (PolyglotException e) {
                session.close(CloseStatus.BAD_DATA);
                return;
            }

            broadcast(key, room, session, new BinaryMessage(patch),
                    new TextMessage(room.dirtySince == null ? "saved" : "pending"));
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        var connection = connections.remove(session.getId());
        if (connection == null) return;

        synchronized (connection.room()) {
            connection.room().members.remove(session);
        }
    }

    @Scheduled(fixedDelay = 250)
    void autosave() {
        flush(false);
    }

    @PreDestroy
    void flushOnShutdown() {
        flush(true);
    }

    private void flush(boolean force) {
        var now = Instant.now();
        rooms.forEach((key, room) -> {
            synchronized (room) {
                if (room.dirtySince != null && (force || due(room, now))) {
                    try {
                        persist(key, room);
                        room.persisted = room.snapshot;
                        room.dirtySince = null;
                        room.retryAt = null;
                    } catch (RuntimeException e) {
                        if (e instanceof ApiException api
                                && (key.kind().missing == api.getInfo() || api.getInfo() == ApiInfo.PROJECT_NOT_FOUND
                                || api.getInfo() == ApiInfo.PAGE_CONTENT_CHANGED)) {
                            removeRoom(key, room);
                            return;
                        }
                        LOG.warn("Could not autosave {}", key, e);
                        room.retryAt = now.plusSeconds(5);
                    }
                    if (!force) broadcast(key, room, null, new TextMessage(room.retryAt == null ? "saved" : "save-error"));
                }
                if (room.dirtySince == null && room.members.isEmpty()) rooms.remove(key, room);
            }
        });
    }

    private boolean due(Room room, Instant now) {
        if (room.retryAt != null && now.isBefore(room.retryAt)) return false;
        return !now.isBefore(room.lastEdit.plus(timings.autosaveIdleDelay()))
                || !now.isBefore(room.dirtySince.plus(timings.autosaveMaxDelay()));
    }

    @TransactionalEventListener
    public void fieldsChanged(CardFieldService.FieldsChanged event) {
        rooms.forEach((key, room) -> {
            if (key.projectId().equals(event.projectUuid()) && event.cardTypeUuid().equals(room.cardTypeId)) {
                synchronized (room) {
                    broadcast(key, room, null, new TextMessage("fields-changed"));
                }
            }
        });
    }

    @TransactionalEventListener
    public void pageChanged(PageContentChanged event) {
        var key = new DocumentKey(Kind.PAGE, event.projectUuid(), event.pageUuid());
        var room = rooms.get(key);
        if (room == null) return;
        synchronized (room) {
            if (rooms.get(key) != room) return;
            if (event.page() == null) {
                removeRoom(key, room);
                return;
            }

            var before = room.persisted;
            String savedText = event.page().description().replace("\r\n", "\n").replace('\r', '\n');
            String savedTitle = event.page().title();
            String liveText = savedText.equals(before.text()) ? room.snapshot.text() : savedText;
            String liveTitle = savedTitle.equals(before.values().get("title"))
                    ? room.snapshot.values().get("title") : savedTitle;
            try {
                room.snapshot = yjs.replacePageContent(room.snapshot, liveTitle, liveText);
                room.persisted = new YjsRuntime.Snapshot(room.snapshot.state(), savedText, Map.of("title", savedTitle));
                if (sameContent(room.snapshot, room.persisted)) {
                    room.dirtySince = null;
                    room.retryAt = null;
                }
                broadcast(key, room, null, new BinaryMessage(room.snapshot.state()),
                        new TextMessage(room.dirtySince == null ? "saved" : "pending"));
            } catch (PolyglotException e) {
                LOG.warn("Impossible de resynchroniser la page {}", key.entityId(), e);
                removeRoom(key, room);
            }
        }
    }

    private void removeRoom(DocumentKey key, Room room) {
        rooms.remove(key, room);
        for (var peer : List.copyOf(room.members.keySet())) {
            connections.remove(peer.getId());
            close(peer, CloseStatus.POLICY_VIOLATION);
        }
        room.members.clear();
    }

    private void broadcast(DocumentKey key, Room room, WebSocketSession sender, WebSocketMessage<?>... messages) {
        for (var member : List.copyOf(room.members.entrySet())) {
            var peer = member.getKey();
            try {
                if (peer.isOpen() && access.allows(member.getValue(), key.projectId(), key.kind().read)) {
                    if (peer == sender) peer.sendMessage(new TextMessage("accepted"));
                    for (var message : messages) {
                        peer.sendMessage(message instanceof BinaryMessage binary
                                ? new BinaryMessage(binary.getPayload().asReadOnlyBuffer()) : message);
                    }
                    continue;
                }
                close(peer, CloseStatus.POLICY_VIOLATION);
            } catch (IOException e) {
                close(peer, CloseStatus.SERVER_ERROR);
            }
            room.members.remove(peer);
        }
    }

    private void close(WebSocketSession session, CloseStatus status) {
        try {
            if (session.isOpen()) session.close(status);
        } catch (IOException e) {
            LOG.debug("Could not close the WebSocket {}", session.getId(), e);
        }
    }

    private DocumentSeed loadDocument(DocumentKey key) {
        var values = new HashMap<String, String>();
        String description;
        UUID cardTypeId = null;
        switch (key.kind()) {
            case PROJECT -> description = projects.getProject(key.projectId()).description();
            case PAGE -> {
                var page = pages.getPage(key.projectId(), key.entityId());
                description = page.description();
                values.put("title", page.title());
            }
            case CARD_TYPE -> {
                var type = types.getCardType(key.projectId(), key.entityId());
                description = type.description();
                values.put("title", type.title());
                cardTypeId = key.entityId();
            }
            case CARD -> {
                var card = cards.getCard(key.projectId(), key.entityId());
                description = card.description();
                values.put("title", card.title());
                if (card.fieldValues() != null) {
                    for (var field : card.fieldValues()) {
                        if (field != null && field.key() != null && field.value() != null) {
                            values.put(FIELD_PREFIX + field.key(), field.value());
                        }
                    }
                }
                cardTypeId = card.cardTypeUUID();
            }
            default -> throw new IllegalStateException();
        }
        return new DocumentSeed(description, values, cardTypeId);
    }

    private void persist(DocumentKey key, Room room) {
        var before = room.persisted;
        var next = room.snapshot;
        if (sameContent(before, next)) return;

        String description = before.text().equals(next.text()) ? null : next.text();
        String title = Objects.equals(before.values().get("title"), next.values().get("title"))
                ? null : next.values().get("title");
        switch (key.kind()) {
            case PROJECT -> projects.autosaveDescription(key.projectId(), description);
            case PAGE -> pages.autosave(key.projectId(), key.entityId(), title, description,
                    before.values().get("title"), before.text());
            case CARD_TYPE -> types.autosave(key.projectId(), key.entityId(), title, description);
            case CARD -> {
                var fields = new HashMap<String, String>();
                next.values().forEach((name, value) -> {
                    if (name.startsWith(FIELD_PREFIX) && !Objects.equals(before.values().get(name), value)) {
                        fields.put(name.substring(FIELD_PREFIX.length()), value);
                    }
                });
                cards.autosave(key.projectId(), key.entityId(), title, description, fields);
            }
        }
    }

    private boolean sameContent(YjsRuntime.Snapshot first, YjsRuntime.Snapshot second) {
        return first.text().equals(second.text()) && first.values().equals(second.values());
    }
}
