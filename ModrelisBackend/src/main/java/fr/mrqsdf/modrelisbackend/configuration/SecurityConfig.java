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

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService userDetailsService(UserRepository users) {
        return email -> users.findByMailIgnoreCase(email.trim())
                .map(user -> org.springframework.security.core.userdetails.User
                        .withUsername(user.getMail())
                        .password(user.getPassword())
                        .authorities(globalAuthorities(user.getRole()))
                        .build())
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
            CsrfTokenRepository csrfTokens
    ) throws Exception {
        return http
                .securityContext(context -> context.securityContextRepository(contexts))
                .csrf(csrf -> csrf.csrfTokenRepository(csrfTokens))
                .requestCache(cache -> cache.disable())
                .exceptionHandling(errors -> errors.authenticationEntryPoint(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET, "/api/logging/csrf").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/logging/login").permitAll()
                        .requestMatchers("/api/settings/**").hasRole("ADMIN")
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
