"use client";

import { useWorkspaceParams } from "@/features/workspace/useWorkspaceParams";
import {useEffect, useState} from "react";
import type {ProjectDto} from "@/features/projects/project.types";
import {getProject} from "@/features/projects/project.api";
import {CollaborativeDescription} from "@/features/cards/CollaborativeDescription";
import DocumentHeader from "../markdown/DocumentHeader";
import ProjectQuickLinks from "./ProjectQuickLinks";

export function ProjectSkeleton() {
    return (
        <div role="status" className="space-y-3 motion-safe:animate-pulse">
            <span className="sr-only">Chargement du projet…</span>
            <div aria-hidden="true" className="h-10 w-48 rounded-[5px] bg-(--tonal-a10)" />
            <div aria-hidden="true" className="h-16 rounded-[10px] bg-(--tonal-a10)" />
        </div>
    );
}

function Project() {

    const { projectSlug } = useWorkspaceParams<{ projectSlug: string }>();
    const [project, setProject] = useState<ProjectDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>();
    const uuid = projectSlug?.split("--").at(-1) || "";


    useEffect(() => {
        if (!uuid) return;

        const controller = new AbortController();


        async function fetchProject() {
            setLoading(true);
            setError(undefined);

            try {
                const project = await getProject(uuid, controller.signal);
                if (!controller.signal.aborted) setProject(project);
            } catch (err) {
                if (!controller.signal.aborted) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Erreur lors du chargement du projet",
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void fetchProject();

        return () => controller.abort();

    }, [uuid]);

    if (!uuid) {
        return <p>UUID du projet manquant dans l&#39;URL.</p>;
    }

    if (loading) {
        return <ProjectSkeleton />;
    }

    if (error) {
        return <p role="alert" className="text-red-300">Erreur : {error}</p>;
    }

    if (project === null) {
        return <p>Aucun projet.</p>;
    }

    return (
        <div key={project.uuid} className="space-y-6">
            <DocumentHeader kind="project" createdAt={project.createdAt} updatedAt={project.updatedAt}
                            memberCount={project.memberCount}>
                {project.name}
            </DocumentHeader>
            <ProjectQuickLinks projectUuid={project.uuid}
                               projectHref={`/${encodeURIComponent(projectSlug)}`} />
            <CollaborativeDescription kind="projects" projectUuid={project.uuid}
                                      label="Description du projet" initialDescription={project.description}/>
        </div>
    );
}

export default Project;
