import Project, { ProjectSkeleton } from "@/features/projects/Project";
import { Suspense } from "react";
import styles from "@/features/markdown/Document.module.css";

export function generateStaticParams() {
    return [{ projectSlug: "project-build-template" }];
}

export default function ProjectPage() {
    return (
        <section className={styles.document}>
            <Suspense fallback={<ProjectSkeleton />}>
                <Project />
            </Suspense>
        </section>
    );
}
