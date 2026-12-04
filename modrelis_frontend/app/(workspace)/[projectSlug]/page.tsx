import Project, { ProjectSkeleton } from "@/features/projects/Project";
import { Suspense } from "react";
import Link from "next/link";

async function CardsLink({ params }: { params: Promise<{ projectSlug: string }> }) {
    const { projectSlug } = await params;
    return (
        <Link href={`/${encodeURIComponent(projectSlug)}/c`}
              className="inline-flex rounded-md bg-(--primary-a10) px-4 py-2 text-white hover:bg-(--primary-a20)">
            Afficher les cartes
        </Link>
    );
}

export default function ProjectPage({ params }: { params: Promise<{ projectSlug: string }> }) {
  return (
      <section>
          <header className="border-b border-white/20 px-5 py-3">
              <Link href="/" className="inline-flex items-center gap-2">
                  <span aria-hidden="true">←</span> Projets
              </Link>
          </header>
          <div className="mx-auto max-w-3xl space-y-5 p-5">
              <Suspense fallback={<ProjectSkeleton />}>
                  <Project />
              </Suspense>
              <Suspense fallback={null}><CardsLink params={params} /></Suspense>
          </div>
      </section>
  );
}
