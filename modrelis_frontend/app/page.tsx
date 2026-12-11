import Link from "next/link";
import ProjectsList from "@/features/projects/ProjectsList";

export default function Home() {
    return (
        <main className="mx-auto w-full max-w-3xl space-y-6 p-5 sm:p-8">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl">Projets</h1>
                <Link href="/settings" className="rounded-md bg-(--tonal-a10) px-4 py-2 text-sm hover:bg-(--tonal-a20)">
                    Paramètres
                </Link>
            </header>
            <ProjectsList />
        </main>
    );
}
