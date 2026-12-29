package fr.mrqsdf.modrelisbackend.configuration;

import fr.mrqsdf.modrelisbackend.entity.Permission;
import fr.mrqsdf.modrelisbackend.entity.Role;
import fr.mrqsdf.modrelisbackend.repository.UserRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;

import java.util.stream.Stream;

@Configuration
public class SecurityConfig {
    private static final String[] FRONTEND_PATHS = {
            "/", "/index.html", "/index.txt", "/{segment:__next\\..*}/**",
            "/login", "/login/**", "/settings", "/settings/**",
            "/project-{slug}", "/project-{slug}/**", "/_next/**", "/favicon.ico",
            "/file.svg", "/globe.svg", "/next.svg", "/vercel.svg", "/window.svg"
    };

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService userDetailsService(UserRepository users) {
        return email -> users.findByMailIgnoreCase(email.trim())
                .map(user -> new ModrelisPrincipal(user.getUuid(), user.getMail(), user.getPassword(),
                        globalAuthorities(user.getRole())))
                .orElseThrow(() -> new UsernameNotFoundException("Identifiants invalides"));
    }

    private String[] globalAuthorities(Role role) {
        if (role == null || !role.isAdminRole()) {
            return new String[0];
        }
        Stream<String> permissions = role.getPermissions().stream().map(Permission::getNameKey);
        if ("ROLE_ADMIN".equals(role.getName())) {
            permissions = Stream.concat(Stream.of("ROLE_ADMIN"), permissions);
        }
        return permissions.toArray(String[]::new);
    }

    @Bean
    AuthenticationManager authenticationManager(
            UserDetailsService users, PasswordEncoder passwordEncoder
    ) {
        var provider = new DaoAuthenticationProvider(users);
        provider.setPasswordEncoder(passwordEncoder);
        return new ProviderManager(provider);
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    CsrfTokenRepository csrfTokenRepository() {
        return new HttpSessionCsrfTokenRepository();
    }

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SecurityContextRepository contexts,
            CsrfTokenRepository csrfTokens,
            ProjectAccess projectAccess
    ) throws Exception {
        return http
                .securityContext(context -> context.securityContextRepository(contexts))
                .csrf(csrf -> csrf.csrfTokenRepository(csrfTokens))
                .requestCache(cache -> cache.disable())
                .exceptionHandling(errors -> errors.authenticationEntryPoint(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET, FRONTEND_PATHS).permitAll()
                        .requestMatchers(HttpMethod.HEAD, FRONTEND_PATHS).permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/logging/csrf").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/logging/login").permitAll()
                        .requestMatchers("/api/settings/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/projects").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/projects").hasAuthority(ProjectAccess.CREATE_PROJECT)
                        .requestMatchers(HttpMethod.GET, "/api/projects/{projectUuid}")
                            .access(projectAccess.requires(ProjectAccess.READ_PROJECT))
                        .requestMatchers(HttpMethod.POST, "/api/projects/{projectUuid}")
                            .access(projectAccess.requires("permission.project.update_project.name"))
                        .requestMatchers(HttpMethod.DELETE, "/api/projects/{projectUuid}")
                            .access(projectAccess.requires("permission.project.delete_project.name"))
                        .requestMatchers(HttpMethod.GET, "/api/projects/{projectUuid}/cards",
                                "/api/projects/{projectUuid}/cards/*")
                            .access(projectAccess.requires("permission.card.read_card.name"))
                        .requestMatchers(HttpMethod.POST, "/api/projects/{projectUuid}/cards")
                            .access(projectAccess.requires("permission.card.create_card.name"))
                        .requestMatchers(HttpMethod.POST, "/api/projects/{projectUuid}/cards/*/update",
                                "/api/projects/{projectUuid}/cards/*/move")
                            .access(projectAccess.requires("permission.card.update_card.name"))
                        .requestMatchers(HttpMethod.DELETE, "/api/projects/{projectUuid}/cards/*")
                            .access(projectAccess.requires("permission.card.delete_card.name"))
                        .requestMatchers(HttpMethod.GET, "/api/projects/{projectUuid}/card-type",
                                "/api/projects/{projectUuid}/card-type/*", "/api/projects/{projectUuid}/card-type/*/fields")
                            .access(projectAccess.requires("permission.card.read_card_type.name"))
                        .requestMatchers(HttpMethod.POST, "/api/projects/{projectUuid}/card-type")
                            .access(projectAccess.requires("permission.card.create_card_type.name"))
                        .requestMatchers(HttpMethod.POST, "/api/projects/{projectUuid}/card-type/*",
                                "/api/projects/{projectUuid}/card-type/*/fields", "/api/projects/{projectUuid}/card-type/*/fields/*")
                            .access(projectAccess.requires("permission.card.update_card_type.name"))
                        .requestMatchers(HttpMethod.DELETE, "/api/projects/{projectUuid}/card-type/*")
                            .access(projectAccess.requires("permission.card.delete_card_type.name"))
                        .requestMatchers(HttpMethod.DELETE, "/api/projects/{projectUuid}/card-type/*/fields/*")
                            .access(projectAccess.requires("permission.card.update_card_type.name"))
                        .requestMatchers(HttpMethod.GET, "/api/projects/{projectUuid}/pages", "/api/projects/{projectUuid}/pages/*")
                            .access(projectAccess.requires("permission.page.read_page.name"))
                        .requestMatchers(HttpMethod.POST, "/api/projects/{projectUuid}/pages")
                            .access(projectAccess.requires("permission.page.create_page.name"))
                        .requestMatchers(HttpMethod.PUT, "/api/projects/{projectUuid}/pages/*")
                            .access(projectAccess.requires("permission.page.update_page.name"))
                        .requestMatchers(HttpMethod.PATCH, "/api/projects/{projectUuid}/pages/*/parent")
                            .access(projectAccess.requires("permission.page.update_page.name"))
                        .requestMatchers(HttpMethod.DELETE, "/api/projects/{projectUuid}/pages/*")
                            .access(projectAccess.requires("permission.page.delete_page.name"))
                        .requestMatchers("/api/projects/**").denyAll()
                        .requestMatchers(HttpMethod.GET, "/api/users")
                            .hasAuthority("permission.user.read_user.name")
                        .requestMatchers(HttpMethod.POST, "/api/users/search")
                            .hasAuthority("permission.user.read_user.name")
                        .requestMatchers(HttpMethod.POST, "/api/users")
                            .hasAuthority("permission.user.create_user.name")
                        .requestMatchers(HttpMethod.POST, "/api/users/*/update", "/api/users/*/reset-password")
                            .hasAuthority("permission.user.update_user.name")
                        .requestMatchers(HttpMethod.DELETE, "/api/users/*")
                            .hasAuthority("permission.user.delete_user.name")
                        .requestMatchers("/api/users/**").denyAll()
                        .anyRequest().authenticated())
                .logout(logout -> logout
                        .logoutUrl("/api/logging/logout")
                        .logoutSuccessHandler(
                                new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
                .build();
    }

}
