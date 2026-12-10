package fr.mrqsdf.modrelisbackend.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties("modrelis.persistence")
public record PersistenceProperties(
        Duration autosaveIdleDelay,
        Duration autosaveMaxDelay,
        Duration gitCommitInterval
) {
    public PersistenceProperties {
        requirePositive(autosaveIdleDelay, "autosave-idle-delay");
        requirePositive(autosaveMaxDelay, "autosave-max-delay");
        requirePositive(gitCommitInterval, "git-commit-interval");
    }

    private static void requirePositive(Duration value, String property) {
        if (value == null || !value.isPositive()) {
            throw new IllegalArgumentException("modrelis.persistence." + property + " must be positive");
        }
    }
}
