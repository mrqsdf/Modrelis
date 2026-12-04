"use client";

import {useParams} from "next/navigation";
import {useEffect, useState} from "react";
import type {ProjectDto} from "@/features/projects/project.types";
import {getProject, updateProject} from "@/features/projects/project.api";
import ActionForm from "../ActionForm";
import {useApiFeedback} from "../ApiFeedback";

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

    const { projectSlug } = useParams<{ projectSlug: string }>();
    const [project, setProject] = useState<ProjectDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>();
    const { succeed } = useApiFeedback();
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
        <div className="space-y-2.5">
            <h1 className="w-fit max-w-full rounded-[5px] bg-(--tonal-a10) p-2.5 text-2xl wrap-break-word">
                {project.name}
            </h1>
            <p className="rounded-[10px] bg-(--tonal-a10) p-4 text-zinc-300">
                Créé le {new Date(project.createdAt).toLocaleDateString("fr-FR")}
            </p>
            <ActionForm key={project.uuid} label="Save" resetOnSuccess={false} action={async form => {
                const description = String(form.get("description"));
                if (!description.trim()) throw new Error("Saisis une description.");
                setProject(await updateProject(project.uuid, description));
                succeed("Les modifications du projet ont été enregistrées.");
            }}>
                <label className="block space-y-2">
                    <span>Description du projet</span>
                    <textarea name="description" defaultValue={project.description ?? ""} required
                              className="min-h-32 w-full resize-y rounded-[10px] bg-(--tonal-a10) p-4" />
                </label>
            </ActionForm>
        </div>
    );
}

export default Project;
