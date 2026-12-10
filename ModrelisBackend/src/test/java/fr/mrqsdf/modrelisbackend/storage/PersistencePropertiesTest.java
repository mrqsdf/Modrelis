package fr.mrqsdf.modrelisbackend.storage;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.Banner;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.TestConfiguration;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PersistencePropertiesTest {

    @Test
    void loadsDurationsFromAnExternalDotEnv(@TempDir Path directory) throws Exception {
        Path envFile = Files.writeString(directory.resolve(".env"), """
                MODRELIS_AUTOSAVE_IDLE_DELAY=45s
                MODRELIS_AUTOSAVE_MAX_DELAY=12m
                MODRELIS_GIT_COMMIT_INTERVAL=7m
                """);

        try (var context = new SpringApplicationBuilder(PropertiesConfiguration.class)
                .web(WebApplicationType.NONE)
                .bannerMode(Banner.Mode.OFF)
                .run("--spring.config.import=" + envFile.toUri() + "[.properties]")) {
            var properties = context.getBean(PersistenceProperties.class);
            assertEquals(Duration.ofSeconds(45), properties.autosaveIdleDelay());
            assertEquals(Duration.ofMinutes(12), properties.autosaveMaxDelay());
            assertEquals(Duration.ofMinutes(7), properties.gitCommitInterval());
        }
    }

    @TestConfiguration(proxyBeanMethods = false)
    @EnableConfigurationProperties(PersistenceProperties.class)
    static class PropertiesConfiguration {
    }
}
