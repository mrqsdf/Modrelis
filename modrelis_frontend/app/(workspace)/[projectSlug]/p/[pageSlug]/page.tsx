import {Suspense} from "react";
import PageScreen from "@/features/pages/PageScreen";
import {ProjectMobileNavigation} from "@/features/pages/PageNavigation";
import {ProjectSkeleton} from "@/features/projects/Project";

export default function Page() {
    return (
        <div className="mx-auto max-w-3xl space-y-5 p-5">
            <Suspense fallback={<ProjectSkeleton/>}>
                <ProjectMobileNavigation/>
                <PageScreen/>
            </Suspense>
        </div>
    );
}
