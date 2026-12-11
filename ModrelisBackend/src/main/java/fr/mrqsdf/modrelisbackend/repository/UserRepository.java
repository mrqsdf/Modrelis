package fr.mrqsdf.modrelisbackend.repository;

import fr.mrqsdf.modrelisbackend.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    @Query("""
            select u from User u
            where (:email is null or locate(lower(trim(:email)), lower(u.mail)) > 0)
              and (:username is null or locate(lower(trim(:username)), lower(u.username)) > 0)
            """)
    List<User> searchUsers(@Param("email") String email, @Param("username") String username);

    @EntityGraph(attributePaths = {"role", "role.permissions"})
    Optional<User> findByMailIgnoreCase(String mail);
}
