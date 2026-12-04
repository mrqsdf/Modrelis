import type { ProjectDto } from "./project.types";

export async function getProjects(
    signal?: AbortSignal,
): Promise<ProjectDto[]> {
    const response = await fetch("/api/projects", {
        method: "GET",
        headers: {
            Accept: "application/json",
        },
        signal,
    });

    if (!response.ok) {
        throw new Error(
            `Impossible de récupérer les projets (${response.status})`,
        );
    }

    return await response.json() as Promise<ProjectDto[]>;
}

export async function getProject(
    projectId: string,
    signal?: AbortSignal,
): Promise<ProjectDto> {
    const response = await fetch(`/api/projects/${projectId}`, {
        method: "GET",
        headers: {
            Accept: "application/json",
        },
        signal,
    });

    if (!response.ok) {
        throw new Error(
            `Impossible de récupérer le projet (${response.status})`,
        );
    }

    return await response.json() as Promise<ProjectDto>;
}