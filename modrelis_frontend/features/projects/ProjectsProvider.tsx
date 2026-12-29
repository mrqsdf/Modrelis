"use client";

import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useWorkspaceParams } from "@/features/workspace/useWorkspaceParams";
import { useApiFeedback } from "../ApiFeedback";
import { uuidFromSlug } from "../pages/ProjectPages";
import Modal from "../ui/Modal";
import TextField from "../ui/TextField";
import { createProject, deleteProject, getProjects } from "./project.api";
import type { ProjectDto } from "./project.types";

type ProjectsState = { projects?: ProjectDto[]; error?: string };
type ProjectAction = { kind: "create" } | { kind: "delete"; project: ProjectDto };
const ProjectsContext = createContext<ProjectsState & {
    openCreate: () => void;
    openDelete: (project: ProjectDto) => void;
}>({ openCreate: () => {}, openDelete: () => {} });

export function useProjects() {
    return useContext(ProjectsContext);
}

export function projectHref(project: ProjectDto) {
    const slug = encodeURIComponent(project.name.trim().replace(/[\s/\\%;-]+/g, "-"));
    return `/project-${slug}--${project.uuid}`;
}

export function ProjectsProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<ProjectsState>({});
    const [action, setAction] = useState<ProjectAction>();
    const [pending, setPending] = useState(false);
    const [actionError, setActionError] = useState<string>();
    const { confirm } = useApiFeedback();
    const router = useRouter();
    const { projectSlug } = useWorkspaceParams<{ projectSlug?: string }>();

    useEffect(() => {
        const controller = new AbortController();
        void getProjects(controller.signal).then(projects => {
            if (!controller.signal.aborted) setState({ projects });
        }).catch((error: unknown) => {
            if (!controller.signal.aborted) {
                setState({ error: error instanceof Error ? error.message : "Impossible de charger les projets." });
            }
        });
        return () => controller.abort();
    }, []);

    function open(next: ProjectAction) {
        setActionError(undefined);
        setAction(next);
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!action || pending) return;
        const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
        if (action.kind === "create" && !name) {
            setActionError("Saisissez un nom de projet.");
            return;
        }

        setPending(true);
        setActionError(undefined);
        try {
            if (action.kind === "create") {
                const project = await confirm(createProject(name));
                setState(current => ({ projects: [...(current.projects ?? []), project] }));
            } else {
                const { uuid } = action.project;
                await confirm(deleteProject(uuid));
                setState(current => ({ projects: current.projects?.filter(project => project.uuid !== uuid) }));
                if (uuidFromSlug(projectSlug) === uuid) router.replace("/");
            }
            setAction(undefined);
        } catch (error) {
            setActionError(error instanceof Error ? error.message : "L’action a échoué.");
        } finally {
            setPending(false);
        }
    }

    const close = () => setAction(undefined);
    return (
        <ProjectsContext.Provider value={{
            ...state,
            openCreate: () => open({ kind: "create" }),
            openDelete: project => open({ kind: "delete", project }),
        }}>
            {children}
            {action && (
                <Modal title={action.kind === "create" ? "Nouveau projet" : "Supprimer le projet"}
                       dismiss={close} busy={pending}>
                    <form method="post" onSubmit={submit} aria-busy={pending}>
                        <fieldset disabled={pending}>
                            {action.kind === "create"
                                ? <TextField name="name" label="Nom du projet" required maxLength={255} autoFocus />
                                : <p>Supprimer « {action.project.name} » ainsi que ses cartes et types de cartes ?</p>}
                            {actionError && <p className="field-error" role="alert">{actionError}</p>}
                            <div className="dialog-footer">
                                <button type="button" className="btn btn--secondary" onClick={close}>Annuler</button>
                                {action.kind === "create"
                                    ? <button className="btn btn--primary" type="submit">{pending ? "Création…" : "Créer"}</button>
                                    : <button className="btn btn--danger" type="submit">{pending ? "Suppression…" : "Confirmer la suppression"}</button>}
                            </div>
                        </fieldset>
                    </form>
                </Modal>
            )}
        </ProjectsContext.Provider>
    );
}
