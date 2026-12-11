package fr.mrqsdf.modrelisbackend.configuration;

import fr.mrqsdf.modrelisbackend.repository.ProjectUserRepository;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class ProjectAccess {
    public static final String READ_PROJECT = "permission.project.read_project.name";
    public static final String CREATE_PROJECT = "permission.project.create_project.name";

    private final ProjectUserRepository members;

    public ProjectAccess(ProjectUserRepository members) {
        this.members = members;
    }

    public AuthorizationManager<RequestAuthorizationContext> requires(String permission) {
        return (authentication, request) -> {
            var principal = authentication.get().getPrincipal();
            String projectId = request.getVariables().get("projectUuid");
            if (!(principal instanceof ModrelisPrincipal account) || projectId == null) {
                return new AuthorizationDecision(false);
            }
            UUID uuid;
            try {
                uuid = UUID.fromString(projectId);
            } catch (IllegalArgumentException ex) {
                return new AuthorizationDecision(false);
            }
            return new AuthorizationDecision(allows(account.getUserId(), uuid, permission));
        };
    }

    public boolean allows(UUID userId, UUID projectId, String permission) {
        return members.existsByProject_UuidAndUser_UuidAndRole_AdminRoleFalseAndRole_Permissions_NameKey(
                projectId, userId, permission);
    }
}
