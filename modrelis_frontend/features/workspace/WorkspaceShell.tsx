"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ProjectsProvider } from "../projects/ProjectsProvider";
import WorkspaceSidebar from "./WorkspaceSidebar";
import WorkspaceBreadcrumb, { WorkspaceBreadcrumbProvider } from "./WorkspaceBreadcrumb";

const subscribeToHydration = () => () => {};

export default function WorkspaceShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
    const [light, setLight] = useState(false);
    // The production host serves one exported template under different project URLs.
    if (process.env.NODE_ENV === "production" && !hydrated && pathname.startsWith("/project-")) {
        return <p role="status" className="p-5">Chargement de l’espace de travail…</p>;
    }

    return (
        <div className={light ? "workspace workspace-light" : "workspace"}>
            <ProjectsProvider>
                <WorkspaceSidebar light={light} toggleTheme={() => setLight(value => !value)} />
                <main className="workspace-main">
                    <WorkspaceBreadcrumbProvider>
                        <WorkspaceBreadcrumb />
                        {children}
                    </WorkspaceBreadcrumbProvider>
                </main>
            </ProjectsProvider>
        </div>
    );
}
