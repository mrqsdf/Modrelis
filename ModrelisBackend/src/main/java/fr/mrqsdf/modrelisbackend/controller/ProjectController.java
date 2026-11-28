package fr.mrqsdf.modrelisbackend.controller;


import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.info.ApiResponse;
import fr.mrqsdf.modrelisbackend.dto.info.Info;
import fr.mrqsdf.modrelisbackend.dto.project.CreateProjectDTO;
import fr.mrqsdf.modrelisbackend.dto.project.ProjectDTO;
import fr.mrqsdf.modrelisbackend.entity.Project;
import fr.mrqsdf.modrelisbackend.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public ResponseEntity<List<ProjectDTO>> getProjects() {
        List<ProjectDTO> projects = projectService.getProjects();

        return ResponseEntity.ok(projects);
    }

    @GetMapping("/{uuid}")
    public ResponseEntity<ProjectDTO> getProject(@PathVariable UUID uuid){

        return ResponseEntity.ok(projectService.getProject(uuid));
    }

    @PostMapping()
    public ResponseEntity<ApiResponse<ProjectDTO>> addProject(
            @Valid @RequestBody CreateProjectDTO request
    ) {
        Project project = projectService.registerNewProject(request.name());

        ProjectDTO data = new ProjectDTO(
                project.getName(),
                project.getUuid(),
                project.getCreatedAt(),
                project.getUpdatedAt()
        );

        ApiInfo info = ApiInfo.PROJECT_CREATED;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info, data));
    }

    @DeleteMapping("/{uuid}")
    public ResponseEntity<Info> removeProject(
            @PathVariable UUID uuid
    ) {
        projectService.removeProject(uuid);

        ApiInfo info = ApiInfo.PROJECT_REMOVED;

        return ResponseEntity
                .status(info.httpStatus())
                .body(ApiResponse.of(info));
    }

}
