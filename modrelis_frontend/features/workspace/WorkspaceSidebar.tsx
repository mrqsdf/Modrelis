"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useApiFeedback } from "../ApiFeedback";
import { PageNavigation } from "../pages/PageNavigation";
import { useProjectPages } from "../pages/ProjectPages";
import { projectHref, useProjects } from "../projects/ProjectsProvider";
import { logout } from "../session.api";
import Brand from "../ui/Brand";
import Icon from "../ui/Icon";
import ProjectSearch from "./ProjectSearch";
import ContextLink from "../ui/ContextLink";
import ContextMenu, { useContextMenu } from "../ui/ContextMenu";

export default function WorkspaceSidebar({ light, toggleTheme }: { light: boolean; toggleTheme: () => void }) {
    const pathname = usePathname().replace(/\/$/, "") || "/";
    const workspace = useProjectPages();
    const { projects, openCreate, openDelete } = useProjects();
    const workspaceMenu = useContextMenu();
    const [searchProject, setSearchProject] = useState<string>();
    const projectUuid = workspace?.projectUuid;
    const [signingOut, setSigningOut] = useState(false);
    const { fail } = useApiFeedback();
    const cardsHref = workspace && `${workspace.projectHref}/c`;

    useEffect(() => {
        function searchShortcut(event: KeyboardEvent) {
            if (!projectUuid || event.defaultPrevented || (!event.ctrlKey && !event.metaKey) || event.key.toLowerCase() !== "k"
                || document.querySelector("dialog[open]")) return;
            event.preventDefault();
            setSearchProject(projectUuid);
        }

        window.addEventListener("keydown", searchShortcut);
        return () => window.removeEventListener("keydown", searchShortcut);
    }, [projectUuid]);

    async function signOut() {
        setSigningOut(true);
        try {
            await logout();
            window.location.replace("/login/");
        } catch (error) {
            fail(error);
            setSigningOut(false);
        }
    }

    return (
        <aside className="workspace-sidebar">
            <Link href="/" aria-label="Modrelis, accueil" onContextMenu={workspaceMenu.onContextMenu}><Brand /></Link>
            <ContextMenu menu={workspaceMenu} label="Menu de l’espace de travail" trigger={false}>
                <Link href="/settings" className="workspace-nav" onClick={workspaceMenu.close}><Icon name="settings" /> Paramètres</Link>
                <button type="button" className="workspace-nav" disabled={signingOut} onClick={() => {
                    workspaceMenu.close();
                    void signOut();
                }}><Icon name="logout" /> Déconnexion</button>
            </ContextMenu>
            <nav aria-label="Navigation principale" className="workspace-navigation">
                <Link href="/" className="workspace-nav" aria-current={pathname === "/" ? "page" : undefined}>
                    <Icon name="home" /> Tous les projets
                </Link>
                {projectUuid && <button type="button" className="workspace-nav" aria-keyshortcuts="Control+k Meta+k"
                        onClick={() => setSearchProject(projectUuid)}>
                    <Icon name="search" /> Recherche <kbd className="workspace-shortcut" aria-hidden="true">Ctrl K</kbd>
                </button>}
                <div className="workspace-section workspace-section-actions">
                    <h2>Espace de travail</h2>
                    <button type="button" className="workspace-icon-button" aria-label="Nouveau projet"
                            disabled={!projects} onClick={openCreate}><Icon name="plus" /></button>
                </div>
                {projects?.map(project => {
                    const active = project.uuid === workspace?.projectUuid;
                    const href = active ? workspace.projectHref : projectHref(project);
                    return (
                        <ContextLink key={project.uuid} href={href} className={active ? "workspace-nav is-active" : "workspace-nav"}
                              aria-current={pathname === href ? "page" : undefined} menuLabel={`Menu du projet ${project.name}`}
                              actions={close => <button type="button" className="workspace-nav text-(--danger)"
                                                       onClick={() => { close(); openDelete(project); }}>
                                  <Icon name="trash" /> Supprimer le projet
                              </button>}>
                            <Icon name="folder" /> <span className="min-w-0 wrap-break-word">{project.name}</span>
                        </ContextLink>
                    );
                })}
                {cardsHref && (
                    <>
                        <Link href={cardsHref} className="workspace-nav"
                              aria-current={pathname === cardsHref || pathname.startsWith(`${cardsHref}/`) ? "location" : undefined}>
                            <Icon name="cards" /> Fiches
                        </Link>
                        <PageNavigation />
                    </>
                )}
            </nav>
            <div className="workspace-sidebar-footer">
                <Link href="/settings" className="workspace-nav" aria-current={pathname === "/settings" ? "page" : undefined}>
                    <Icon name="settings" /> Paramètres
                </Link>
                <button type="button" className="workspace-nav" aria-pressed={light} onClick={toggleTheme}>
                    <Icon name="moon" /> Changer de thème
                </button>
                <div className="workspace-session">
                    <span className="workspace-avatar"><Icon name="user" /></span>
                    <div className="workspace-session-label">
                        <strong>Mon compte</strong>
                        <span>Espace personnel</span>
                    </div>
                    <button type="button" className="workspace-icon-button" aria-label="Déconnexion"
                            title="Déconnexion" disabled={signingOut} onClick={() => void signOut()}>
                        <Icon name="logout" />
                    </button>
                </div>
            </div>
            {projectUuid && searchProject === projectUuid && (
                <ProjectSearch key={projectUuid} dismiss={() => setSearchProject(undefined)} />
            )}
        </aside>
    );
}
