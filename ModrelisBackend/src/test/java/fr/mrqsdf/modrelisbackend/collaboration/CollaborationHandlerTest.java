package fr.mrqsdf.modrelisbackend.collaboration;

import fr.mrqsdf.modrelisbackend.configuration.ModrelisPrincipal;
import fr.mrqsdf.modrelisbackend.configuration.ProjectAccess;
import fr.mrqsdf.modrelisbackend.dto.card.card.CardDTO;
import fr.mrqsdf.modrelisbackend.dto.page.PageDTO;
import fr.mrqsdf.modrelisbackend.service.CardService;
import fr.mrqsdf.modrelisbackend.service.CardTypeService;
import fr.mrqsdf.modrelisbackend.service.ProjectService;
import fr.mrqsdf.modrelisbackend.service.PageService;
import fr.mrqsdf.modrelisbackend.storage.PersistenceProperties;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.socket.BinaryMessage;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;

import java.net.URI;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class CollaborationHandlerTest {
    @Test
    void opensPageRoomsWithPagePermissionsAndPersistsCollaborativeEdits() throws Exception {
        var projectId = UUID.randomUUID();
        var pageId = UUID.randomUUID();
        var editorId = UUID.randomUUID();
        var editor = session(URI.create("/ws/pages/" + projectId + "/" + pageId), editorId);
        var access = mock(ProjectAccess.class);
        when(access.allows(editorId, projectId, "permission.page.read_page.name")).thenReturn(true);
        when(access.allows(editorId, projectId, "permission.page.update_page.name")).thenReturn(true);
        var pages = mock(PageService.class);
        when(pages.getPage(projectId, pageId)).thenReturn(
                new PageDTO(pageId, projectId, null, "Page", "Original", null, null));
        var runtime = mock(YjsRuntime.class);
        var initial = new YjsRuntime.Snapshot(new byte[] {1}, "Original", Map.of("title", "Page"));
        byte[] patch = {2};
        when(runtime.create("Original", initial.values(), 255)).thenReturn(initial);
        when(runtime.apply(initial, patch, 255, false)).thenReturn(
                new YjsRuntime.Snapshot(new byte[] {3}, "Edited", initial.values()));
        var handler = new CollaborationHandler(mock(CardService.class), mock(CardTypeService.class),
                mock(ProjectService.class), pages, access, runtime,
                new PersistenceProperties(Duration.ofNanos(1), Duration.ofMinutes(10), Duration.ofMinutes(5)));
        handler.afterConnectionEstablished(editor);
        handler.handleBinaryMessage(editor, new BinaryMessage(patch));
        handler.autosave();

        verify(pages).autosave(projectId, pageId, null, "Edited", "Page", "Original");
    }

    @Test
    void broadcastsAFieldToReadersAndAutosavesOnlyThatField() throws Exception {
        UUID projectId = UUID.randomUUID();
        UUID cardId = UUID.randomUUID();
        UUID editorId = UUID.randomUUID();
        UUID readerId = UUID.randomUUID();
        URI uri = URI.create("/ws/cards/" + projectId + "/" + cardId);
        var editor = session(uri, editorId);
        var reader = session(uri, readerId);
        var readPermission = "permission.card.read_card.name";
        var writePermission = "permission.card.update_card.name";
        var access = mock(ProjectAccess.class);
        when(access.allows(editorId, projectId, readPermission)).thenReturn(true);
        when(access.allows(editorId, projectId, writePermission)).thenReturn(true);
        when(access.allows(readerId, projectId, readPermission)).thenReturn(true);
        var cards = mock(CardService.class);
        when(cards.getCard(projectId, cardId)).thenReturn(
                new CardDTO("Card", cardId, UUID.randomUUID(), "Text", List.of(), null, null));
        var yjs = mock(YjsRuntime.class);
        var initial = new YjsRuntime.Snapshot(new byte[] {1}, "Text", Map.of("title", "Card"));
        byte[] patch = {2};
        when(yjs.create("Text", initial.values(), 255)).thenReturn(initial);
        when(yjs.apply(initial, patch, 255, true)).thenReturn(new YjsRuntime.Snapshot(
                new byte[] {3}, "Text", Map.of("title", "Card", "field:Status", "Done")));
        var handler = new CollaborationHandler(cards, mock(CardTypeService.class), mock(ProjectService.class),
                mock(PageService.class), access, yjs, new PersistenceProperties(Duration.ofMinutes(1), Duration.ofMinutes(10),
                Duration.ofMinutes(5)));
        var received = new ArrayList<Byte>();
        recordBinaryMessages(editor, new ArrayList<>());
        recordBinaryMessages(reader, received);
        handler.afterConnectionEstablished(editor);
        handler.afterConnectionEstablished(reader);
        handler.handleBinaryMessage(editor, new BinaryMessage(patch));
        assertEquals(List.of((byte) 1, (byte) 2), received);

        handler.handleBinaryMessage(reader, new BinaryMessage(patch));
        verify(reader).close(CloseStatus.POLICY_VIOLATION);
        handler.flushOnShutdown();
        verify(cards).autosave(projectId, cardId, null, null, Map.of("Status", "Done"));
    }

    @Test
    void rejectsAProjectSocketBeforeLoadingDataWithoutProjectReadPermission() throws Exception {
        var projectId = UUID.randomUUID();
        var projects = mock(ProjectService.class);
        var handler = new CollaborationHandler(mock(CardService.class), mock(CardTypeService.class),
                projects, mock(PageService.class), mock(ProjectAccess.class), mock(YjsRuntime.class),
                new PersistenceProperties(Duration.ofSeconds(30), Duration.ofMinutes(10), Duration.ofMinutes(5)));
        var session = session(URI.create("/ws/projects/" + projectId), UUID.randomUUID());

        handler.afterConnectionEstablished(session);

        verify(session).close(CloseStatus.POLICY_VIOLATION);
        verifyNoInteractions(projects);
    }

    private WebSocketSession session(URI uri, UUID userId) {
        var session = mock(WebSocketSession.class);
        when(session.getId()).thenReturn(userId.toString());
        when(session.getUri()).thenReturn(uri);
        when(session.isOpen()).thenReturn(true);
        var principal = new ModrelisPrincipal(userId, "user@example.test", "hash", new String[0]);
        when(session.getPrincipal()).thenReturn(UsernamePasswordAuthenticationToken.authenticated(
                principal, null, principal.getAuthorities()));
        return session;
    }

    private void recordBinaryMessages(WebSocketSession session, List<Byte> received) throws Exception {
        doAnswer(call -> {
            if (call.getArgument(0) instanceof BinaryMessage binary) {
                received.add(binary.getPayload().get());
            }
            return null;
        }).when(session).sendMessage(any());
    }
}
