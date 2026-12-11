import type { ProjectDto } from "./project.types";
import { ApiRequestError, type ApiResponse } from "../response.api";
import { fetchWithSession } from "../session.api";

async function mutateProject<T>(path: string, method: "POST" | "DELETE", body?: { name: string } | { description: string }): Promise<T> {
    const response = await fetchWithSession(path, {
        method,
        headers: {
            Accept: "application/json",
            ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
        throw new ApiRequestError(response.status, await response.json().catch(() => undefined));
    }

    return response.json();
}

export function createProject(name: string) {
    return mutateProject<ApiResponse<ProjectDto>>("/api/projects", "POST", { name });
}

export function updateProject(projectUuid: string, description: string) {
    return mutateProject<ProjectDto>(`/api/projects/${encodeURIComponent(projectUuid)}`, "POST", { description });
}

export function deleteProject(projectUuid: string) {
    return mutateProject<ApiResponse<null>>(`/api/projects/${encodeURIComponent(projectUuid)}`, "DELETE");
}

export async function getProjects(
    signal?: AbortSignal,
): Promise<ProjectDto[]> {
    const response = await fetchWithSession("/api/projects", {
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
    const response = await fetchWithSession(`/api/projects/${projectId}`, {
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
