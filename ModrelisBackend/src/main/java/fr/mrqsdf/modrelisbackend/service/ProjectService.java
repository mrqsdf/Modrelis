package fr.mrqsdf.modrelisbackend.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.project.ProjectDTO;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.repository.ProjectRepository;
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
    private ProjectRepository projectRepository;

    private final Cache<UUID, Optional<ProjectJson>> projectContentCache = Caffeine.newBuilder()
            .maximumSize(1_000)
            .expireAfterWrite(Duration.ofMinutes(5))
            .build();


    public ProjectService(ProjectRepository projectRepository, FileManager fileManager) {
        this.projectRepository = projectRepository;
        this.fileManager = fileManager;
    }

    @Transactional(readOnly = true)
    public List<ProjectDTO> getProjects() {
        return projectRepository.findAll()
                .stream()
                .map(this::toProjectDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProjectDTO getProject(UUID uuid) {
        return projectRepository.findById(uuid)
                .map(this::toProjectDTO)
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
    public Project updateProject(UUID uuid, String description) {
        Project project = projectRepository.findById(uuid)
                .orElseThrow(() ->
                        new ApiException(ApiInfo.PROJECT_NOT_FOUND)
                );
        project.updateTimer();
        projectRepository.flush();
        fileManager.saveProject(project, description);
        projectContentCache.invalidate(uuid);
        project.setFileContent(description);
        return project;
    }


    @Transactional
    public void removeProject(UUID uuid) {
        Project project = projectRepository.findById(uuid)
                .orElseThrow(() ->
                        new ApiException(ApiInfo.PROJECT_NOT_FOUND)
                );

        projectRepository.delete(project);
    }

    private ProjectDTO toProjectDTO(Project project) {
        projectContentCache
                .get(project.getUuid(), fileManager::loadProjectJson)
                .ifPresent(data -> project.setFileContent(data.description()));
        return new ProjectDTO(
                project.getName(),
                project.getUuid(),
                project.getDescription(),
                project.getCreatedAt(),
                project.getUpdatedAt()
        );
    }

}
