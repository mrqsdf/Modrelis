import ProjectsList from "@/features/projects/ProjectsList";

export default function Home() {
    return (
        <main className="mx-auto w-full max-w-3xl space-y-6 p-5 sm:p-8">
            <h1 className="text-2xl">Projets</h1>
            <ProjectsList />
        </main>
    );
}
