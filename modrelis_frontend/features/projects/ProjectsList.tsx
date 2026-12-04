"use client";

import { useEffect, useState } from "react";
import { getProjects } from "./project.api";
import type { ProjectDto } from "./project.types";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function ProjectsList({ sidebar = false }: { sidebar?: boolean }) {
    const { projectSlug } = useParams<{ projectSlug?: string }>();
    const activeUuid = projectSlug?.split("--").at(-1);
    const [projects, setProjects] = useState<ProjectDto[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>();

    useEffect(() => {
        const controller = new AbortController();

        async function loadProjects() {
            try {
                const result = await getProjects(controller.signal);
                if (!controller.signal.aborted) setProjects(result);
            } catch (error) {
                if (!controller.signal.aborted && error instanceof Error) {
                    setError(error.message);
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }

        void loadProjects();

        return () => controller.abort();
    }, []);

    if (loading) {
        return (
            <div role="status" className="space-y-3 motion-safe:animate-pulse">
                <span className="sr-only">Chargement des projets…</span>
                <div aria-hidden="true" className="h-16 rounded-[10px] bg-(--tonal-a10)" />
                <div aria-hidden="true" className="h-16 rounded-[10px] bg-(--tonal-a10)" />
            </div>
        );
    }

    if (error) {
        return <p role="alert" className="text-red-300">Erreur : {error}</p>;
    }

    if (projects.length === 0) {
        return <p>Aucun projet.</p>;
    }

    return (
        <nav aria-label="Projets">
        <ul className="space-y-3">
            {projects.map((project) => (
                <li key={project.uuid}>
                    <Link href={`/project-${encodeURIComponent(project.name.trim().replace(/[\s-]+/g, "-"))}--${project.uuid}`}
                          aria-current={sidebar && activeUuid === project.uuid ? "true" : undefined}
                          className={`block rounded-[10px] bg-(--tonal-a10) hover:bg-(--tonal-a20) aria-[current=true]:bg-(--tonal-a20) ${sidebar ? "px-4 py-2.5" : "p-4"}`}>
                        <span className={`block wrap-break-word ${sidebar ? "text-sm" : "text-lg"}`}>{project.name}</span>
                        {!sidebar && <span className="text-sm text-zinc-300">
                            Créé le {new Date(project.createdAt).toLocaleDateString("fr-FR")}
                        </span>}
                    </Link>
                </li>
            ))}
        </ul>
        {sidebar && projectSlug && (
            <div className="mt-4 border-t border-white/20 pt-3">
                <Link href={`/${encodeURIComponent(projectSlug)}/c`}
                      className="block rounded-[10px] bg-(--tonal-a10) px-4 py-2.5 text-sm hover:bg-(--tonal-a20)">
                    Liste des fiches
                </Link>
            </div>
        )}
        </nav>
    );
}
