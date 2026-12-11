import type { ReactNode } from "react";
import { Suspense } from "react";
import ProjectsList from "@/features/projects/ProjectsList";
import { ProjectPagesProvider } from "@/features/pages/ProjectPages";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
    return (
        <Suspense fallback={<p role="status" className="p-5">Chargement de l’espace de travail…</p>}>
            <ProjectPagesProvider>
                <div className="min-h-dvh lg:grid lg:grid-cols-[clamp(11rem,22vw,17rem)_minmax(0,1fr)]">
                    <aside className="hidden border-r border-white/20 px-4 py-8 lg:block">
                        <h2 className="mb-5 text-lg">Projets</h2>
                        <Suspense fallback={<p role="status">Chargement des projets…</p>}>
                            <ProjectsList sidebar />
                        </Suspense>
                    </aside>
                    <main className="min-w-0">{children}</main>
                </div>
            </ProjectPagesProvider>
        </Suspense>
    );
}
