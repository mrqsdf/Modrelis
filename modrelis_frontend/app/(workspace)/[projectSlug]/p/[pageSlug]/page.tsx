import {Suspense} from "react";
import PageScreen from "@/features/pages/PageScreen";
import {ProjectSkeleton} from "@/features/projects/Project";
import styles from "@/features/markdown/Document.module.css";

export function generateStaticParams() {
    return [{ projectSlug: "project-build-template", pageSlug: "build-template" }];
}

export default function Page() {
    return (
        <div className={styles.document}>
            <Suspense fallback={<ProjectSkeleton/>}>
                <PageScreen/>
            </Suspense>
        </div>
    );
}
