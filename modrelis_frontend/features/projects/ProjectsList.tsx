"use client";

import { projectHref, useProjects } from "./ProjectsProvider";
import ContextLink from "../ui/ContextLink";
import Icon from "../ui/Icon";
import { MarkdownExcerpt } from "../markdown/MarkdownPreview";

export default function ProjectsList() {
    const { projects, error, openCreate, openDelete } = useProjects();

    return (
        <section className="projects-content" aria-labelledby="projects-title">
            <header className="projects-heading">
                <h1 id="projects-title">Vos projets</h1>
                <button type="button" className="btn btn--primary" disabled={!projects} onClick={openCreate}>
                    <span aria-hidden="true">+</span> Nouveau projet
                </button>
            </header>
            {error && <p role="alert" className="field-error">{error}</p>}
            {!projects && !error && <p role="status">Chargement des projets…</p>}
            {projects && (
                <ul className="projects-grid">
                    {projects.map(project => (
                        <li key={project.uuid} className="project-tile">
                            <ContextLink href={projectHref(project)} className="project-tile-link"
                                         menuLabel={`Menu du projet ${project.name}`}
                                         actions={close => <button type="button" className="workspace-nav text-(--danger)"
                                                           onClick={() => { close(); openDelete(project); }}>
                                             <Icon name="trash" /> Supprimer le projet
                                         </button>}>
                                <span className="project-tile-icon" aria-hidden="true">◇</span>
                                <h2>{project.name}</h2>
                                {project.description && <MarkdownExcerpt source={project.description} tile />}
                                <p className="project-tile-date">
                                    Créé le {new Date(project.createdAt).toLocaleDateString("fr-FR", { dateStyle: "long" })}
                                </p>
                            </ContextLink>
                            <button type="button" className="project-tile-action"
                                    aria-label={`Supprimer le projet ${project.name}`}
                                    onClick={() => openDelete(project)}>
                                Supprimer
                            </button>
                        </li>
                    ))}
                    <li>
                        <button type="button" className="project-tile project-tile-create" onClick={openCreate}>
                            <span className="project-tile-icon" aria-hidden="true">＋</span>
                            Créer un projet
                        </button>
                    </li>
                </ul>
            )}
        </section>
    );
}
