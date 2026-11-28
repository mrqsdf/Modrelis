package fr.mrqsdf.modrelisbackend.service;

import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.project.ProjectDTO;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.repository.ProjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class ProjectService {

    private ProjectRepository projectRepository;


    public ProjectService(ProjectRepository projectRepository) {
        this.projectRepository = projectRepository;
    }

    @Transactional(readOnly = true)
    public List<ProjectDTO> getProjects() {
        return projectRepository.findAll()
                .stream()
                .map(project -> new ProjectDTO(
                        project.getName(),
                        project.getUuid(),
                        project.getCreatedAt(),
                        project.getUpdatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProjectDTO getProject(UUID uuid) {
        return projectRepository.findById(uuid)
                .map(project -> new ProjectDTO(
                        project.getName(),
                        project.getUuid(),
                        project.getCreatedAt(),
                        project.getUpdatedAt()
                ))
                .orElseThrow(() ->
                        new ApiException(ApiInfo.PROJECT_NOT_FOUND)
                );
    }

    public Project registerNewProject(String projectName) {
        return projectRepository.save(new Project(projectName));
    }


    @Transactional
    public void removeProject(UUID uuid) {
        Project project = projectRepository.findById(uuid)
                .orElseThrow(() ->
                        new ApiException(ApiInfo.PROJECT_NOT_FOUND)
                );

        projectRepository.delete(project);
    }
}
