package fr.mrqsdf.modrelisbackend.configuration;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;

import java.util.Arrays;
import java.util.UUID;

public class ModrelisPrincipal extends User {
    private final UUID userId;

    public ModrelisPrincipal(UUID userId, String email, String passwordHash, String[] authorities) {
        super(email, passwordHash, Arrays.stream(authorities).map(SimpleGrantedAuthority::new).toList());
        this.userId = userId;
    }

    public UUID getUserId() {
        return userId;
    }
}
