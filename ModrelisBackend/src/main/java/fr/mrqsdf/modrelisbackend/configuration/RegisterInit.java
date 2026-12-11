package fr.mrqsdf.modrelisbackend.configuration;

import fr.mrqsdf.modrelisbackend.service.DefaultRolesService;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RegisterInit {

    @Bean
    ApplicationRunner initializeDefaultRoles(DefaultRolesService service) {
        return args -> service.createMissingDefaults();
    }

}
