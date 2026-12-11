package fr.mrqsdf.modrelisbackend.collaboration;

import org.springframework.web.socket.WebSocketSession;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

public class Room {
    protected YjsRuntime.Snapshot snapshot;
    protected YjsRuntime.Snapshot persisted;
    protected Instant dirtySince;
    protected Instant lastEdit;
    protected Instant retryAt;
    protected final UUID cardTypeId;
    protected final Map<WebSocketSession, UUID> members = new HashMap<>();

    protected Room(YjsRuntime.Snapshot snapshot, UUID cardTypeId) {
        this.snapshot = snapshot;
        this.persisted = snapshot;
        this.cardTypeId = cardTypeId;
    }


}
