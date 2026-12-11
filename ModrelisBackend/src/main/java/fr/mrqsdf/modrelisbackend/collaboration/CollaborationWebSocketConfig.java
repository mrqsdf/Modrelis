package fr.mrqsdf.modrelisbackend.collaboration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
@EnableScheduling
public class CollaborationWebSocketConfig implements WebSocketConfigurer {
    private final CollaborationHandler handler;
    private final String allowedOrigin;

    public CollaborationWebSocketConfig(
            CollaborationHandler handler,
            @Value("${modrelis.collaboration.allowed-origin:http://localhost:3000}")
            String allowedOrigin
    ) {
        this.handler = handler;
        this.allowedOrigin = allowedOrigin;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(handler, CollaborationHandler.CARD_PATH, CollaborationHandler.PROJECT_PATH,
                        CollaborationHandler.CARD_TYPE_PATH, CollaborationHandler.PAGE_PATH)
                .setAllowedOrigins(allowedOrigin);
    }
}
