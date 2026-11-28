package fr.mrqsdf.modrelisbackend.repository;


import fr.mrqsdf.modrelisbackend.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ProjectRepository extends JpaRepository<Project, UUID> {

}
