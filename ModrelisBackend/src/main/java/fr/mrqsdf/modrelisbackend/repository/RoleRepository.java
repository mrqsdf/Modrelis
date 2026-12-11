package fr.mrqsdf.modrelisbackend.repository;

import fr.mrqsdf.modrelisbackend.entity.Role;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface RoleRepository extends JpaRepository<Role, UUID> {
    boolean existsByNameAndAdminRole(String name, boolean adminRole);

    Optional<Role> findByNameAndAdminRole(String name, boolean adminRole);
}
