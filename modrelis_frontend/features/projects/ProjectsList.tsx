"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { createProject, deleteProject, getProjects } from "./project.api";
import { useApiFeedback } from "../ApiFeedback";
import type { ProjectDto } from "./project.types";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { PageNavigation } from "../pages/PageNavigation";

export default function ProjectsList({ sidebar = false }: { sidebar?: boolean }) {
    const { projectSlug } = useParams<{ projectSlug?: string }>();
    const activeUuid = projectSlug?.split("--").at(-1);
    const [projects, setProjects] = useState<ProjectDto[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>();
    const [showCreate, setShowCreate] = useState(false);
    const [name, setName] = useState("");
    const [deleteCandidate, setDeleteCandidate] = useState<string>();
    const [pending, setPending] = useState<string | null>(null);
    const formId = useId();
    const nameId = useId();
    const { confirm, fail } = useApiFeedback();
    const router = useRouter();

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

    async function addProject(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const projectName = name.trim();
        if (!projectName || pending) return;

        setPending("create");
        try {
            const project = await confirm(createProject(projectName));
            setProjects(items => [...items, project]);
            setName("");
            setShowCreate(false);
        } catch (error) {
            fail(error);
        } finally {
            setPending(null);
        }
    }

    async function removeProject(project: ProjectDto) {
        if (pending || deleteCandidate !== project.uuid) return;

        setPending(project.uuid);
        try {
            await confirm(deleteProject(project.uuid));
            setProjects(items => items.filter(item => item.uuid !== project.uuid));
            setDeleteCandidate(undefined);
            if (activeUuid === project.uuid) router.replace("/");
        } catch (error) {
            fail(error);
        } finally {
            setPending(null);
        }
    }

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

    return (
        <nav aria-label="Projets" className="space-y-3">
        <button type="button" aria-expanded={showCreate} aria-controls={showCreate ? formId : undefined}
                disabled={pending !== null}
                className="rounded-md bg-(--primary-a10) px-4 py-2 text-sm hover:bg-(--primary-a20) disabled:opacity-50"
                onClick={() => setShowCreate(open => !open)}>
            {showCreate ? "Annuler" : "Créer un projet"}
        </button>
        {showCreate && (
            <form id={formId} onSubmit={addProject} className="space-y-2">
                <label className="block text-sm" htmlFor={nameId}>Nom du projet</label>
                <input id={nameId} name="name" required maxLength={255}
                       value={name} onChange={event => setName(event.target.value)} disabled={pending !== null}
                       className="w-full rounded-md bg-(--tonal-a10) px-3 py-2" />
                <button type="submit" disabled={!name.trim() || pending !== null}
                        className="rounded-md bg-(--primary-a10) px-4 py-2 text-sm disabled:opacity-50">
                    {pending === "create" ? "Création…" : "Créer"}
                </button>
            </form>
        )}
        {projects.length === 0 && <p>Aucun projet.</p>}
        <ul className="space-y-3">
            {projects.map((project) => (
                <li key={project.uuid} className="space-y-2">
                    <div className="flex items-start gap-2">
                        <Link href={`/project-${encodeURIComponent(project.name.trim().replace(/[\s-]+/g, "-"))}--${project.uuid}`}
                              aria-current={sidebar && activeUuid === project.uuid ? "true" : undefined}
                              className={`block min-w-0 flex-1 rounded-[10px] bg-(--tonal-a10) hover:bg-(--tonal-a20) aria-[current=true]:bg-(--tonal-a20) ${sidebar ? "px-4 py-2.5" : "p-4"}`}>
                            <span className={`block wrap-break-word ${sidebar ? "text-sm" : "text-lg"}`}>{project.name}</span>
                            {!sidebar && <span className="text-sm text-zinc-300">
                                Créé le {new Date(project.createdAt).toLocaleDateString("fr-FR")}
                            </span>}
                        </Link>
                        <button type="button" disabled={pending !== null}
                                aria-label={`Supprimer le projet ${project.name}`}
                                aria-expanded={deleteCandidate === project.uuid}
                                className="rounded-md bg-(--danger-a0) px-2 py-2 text-xs text-(--text-white-a0) hover:bg-(--danger-a10) disabled:opacity-50"
                                onClick={() => setDeleteCandidate(current => current === project.uuid ? undefined : project.uuid)}>
                            Supprimer
                        </button>
                    </div>
                    {deleteCandidate === project.uuid && (
                        <div role="group" aria-label={`Confirmer la suppression de ${project.name}`}
                             className="space-y-2 rounded-md border border-(--danger-a20) p-3 text-sm">
                            <p>Supprimer « {project.name} » ainsi que ses cartes et types de cartes ?</p>
                            <div className="flex flex-wrap gap-2">
                                <button type="button" disabled={pending !== null}
                                        className="rounded-md bg-(--tonal-a10) px-3 py-2 disabled:opacity-50"
                                        onClick={() => setDeleteCandidate(undefined)}>
                                    Annuler
                                </button>
                                <button type="button" disabled={pending !== null}
                                        className="rounded-md bg-(--danger-a0) px-3 py-2 text-(--text-white-a0) hover:bg-(--danger-a10) disabled:opacity-50"
                                        onClick={() => void removeProject(project)}>
                                    {pending === project.uuid ? "Suppression…" : "Confirmer la suppression"}
                                </button>
                            </div>
                        </div>
                    )}
                </li>
            ))}
        </ul>
        {sidebar && projectSlug && (
            <div className="mt-4 space-y-3 border-t border-white/20 pt-3">
                <Link href={`/${encodeURIComponent(projectSlug)}/c`}
                      className="block rounded-[10px] bg-(--tonal-a10) px-4 py-2.5 text-sm hover:bg-(--tonal-a20)">
                    Liste des fiches
                </Link>
                <PageNavigation/>
            </div>
        )}
        </nav>
    );
}
