package fr.mrqsdf.modrelisbackend;

import fr.mrqsdf.modrelisbackend.storage.PersistenceProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(PersistenceProperties.class)
public class ModrelisBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(ModrelisBackendApplication.class, args);
    }

}
