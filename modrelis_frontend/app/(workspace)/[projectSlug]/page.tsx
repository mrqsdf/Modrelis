import Project, { ProjectSkeleton } from "@/features/projects/Project";
import { ProjectMobileNavigation } from "@/features/pages/PageNavigation";
import { Suspense } from "react";
import Link from "next/link";

export default function ProjectPage() {
  return (
      <section>
          <header className="border-b border-white/20 px-5 py-3">
              <Link href="/" className="inline-flex items-center gap-2">
                  <span aria-hidden="true">←</span> Projets
              </Link>
          </header>
          <div className="mx-auto max-w-3xl space-y-5 p-5">
              <Suspense fallback={<ProjectSkeleton />}>
                  <ProjectMobileNavigation />
                  <Project />
              </Suspense>
          </div>
      </section>
  );
}
