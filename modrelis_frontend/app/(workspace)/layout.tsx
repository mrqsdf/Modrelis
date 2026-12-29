import type { ReactNode } from "react";
import { Suspense } from "react";
import { ProjectPagesProvider } from "@/features/pages/ProjectPages";
import WorkspaceShell from "@/features/workspace/WorkspaceShell";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
    return (
        <Suspense fallback={<p role="status" className="p-5">Chargement de l’espace de travail…</p>}>
            <ProjectPagesProvider>
                <WorkspaceShell>{children}</WorkspaceShell>
            </ProjectPagesProvider>
        </Suspense>
    );
}
