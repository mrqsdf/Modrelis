package fr.mrqsdf.modrelisbackend.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import fr.mrqsdf.modrelisbackend.configuration.ProjectAccess;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.project.ProjectDTO;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.entity.ProjectUser;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.repository.ProjectRepository;
import fr.mrqsdf.modrelisbackend.repository.ProjectUserRepository;
import fr.mrqsdf.modrelisbackend.repository.RoleRepository;
import fr.mrqsdf.modrelisbackend.repository.UserRepository;
import fr.mrqsdf.modrelisbackend.storage.file.FileManager;
import fr.mrqsdf.modrelisbackend.storage.file.json.ProjectJson;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class ProjectService {

    private final FileManager fileManager;
    private final ProjectRepository projectRepository;
    private final ProjectUserRepository members;
    private final RoleRepository roles;
    private final UserRepository users;

    private final Cache<UUID, Optional<ProjectJson>> projectContentCache = Caffeine.newBuilder()
            .maximumSize(1_000)
            .expireAfterWrite(Duration.ofMinutes(5))
            .build();


    public ProjectService(ProjectRepository projectRepository, FileManager fileManager,
                          ProjectUserRepository members, RoleRepository roles, UserRepository users) {
        this.projectRepository = projectRepository;
        this.fileManager = fileManager;
        this.members = members;
        this.roles = roles;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<ProjectDTO> getProjects(UUID userId) {
        return projectRepository.findVisibleProjects(userId, ProjectAccess.READ_PROJECT)
                .stream()
                .map(project -> toProjectDTO(project, null))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProjectDTO getProject(UUID uuid) {
        return projectRepository.findById(uuid)
                .map(project -> toProjectDTO(project, members.countByProject_Uuid(uuid)))
                .orElseThrow(() ->
                        new ApiException(ApiInfo.PROJECT_NOT_FOUND)
                );
    }

    @Transactional
    public Project registerNewProject(String projectName) {
        Project project = new Project(projectName);
        String description = "Initial project description";
        Project savedProject = projectRepository.saveAndFlush(project);
        fileManager.saveProject(savedProject, description);
        savedProject.setFileContent(description);
        return savedProject;
    }

    @Transactional
    public Project registerNewProject(String projectName, UUID creatorId) {
        var creator = users.findById(creatorId).orElseThrow(() -> new ApiException(ApiInfo.USER_NOT_FOUND));
        var owner = roles.findByNameAndAdminRole("ROLE_PROJECT_OWNER", false)
                .orElseThrow(() -> new ApiException(ApiInfo.ROLE_NOT_FOUND));
        var project = registerNewProject(projectName);
        members.save(new ProjectUser(project, creator, owner));
        return project;
    }

    @Transactional
    public Project updateProject(UUID uuid, String description) {
        return updateProject(uuid, description, false);
    }

    @Transactional
    public void autosaveDescription(UUID uuid, String description) {
        updateProject(uuid, description, true);
    }

    private Project updateProject(UUID uuid, String description, boolean deferCommit) {
        Project project = projectRepository.findForUpdateByUuid(uuid)
                .orElseThrow(() ->
                        new ApiException(ApiInfo.PROJECT_NOT_FOUND)
                );
        project.updateTimer();
        projectRepository.flush();
        fileManager.saveProject(project, description, deferCommit);
        projectContentCache.invalidate(uuid);
        project.setFileContent(description);
        return project;
    }


    @Transactional
    public void removeProject(UUID uuid) {
        Project project = projectRepository.findForUpdateByUuid(uuid)
                .orElseThrow(() ->
                        new ApiException(ApiInfo.PROJECT_NOT_FOUND)
                );

        projectRepository.delete(project);
    }

    private ProjectDTO toProjectDTO(Project project, Long memberCount) {
        projectContentCache
                .get(project.getUuid(), fileManager::loadProjectJson)
                .ifPresent(data -> project.setFileContent(data.description()));
        return new ProjectDTO(
                project.getName(),
                project.getUuid(),
                project.getDescription(),
                project.getCreatedAt(),
                project.getUpdatedAt(),
                memberCount
        );
    }

}
