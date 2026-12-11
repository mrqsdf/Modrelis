import Link from "next/link";
import SettingsScreen from "@/features/settings/SettingsScreen";

export default function SettingsPage() {
    return (
        <main className="mx-auto w-full max-w-5xl space-y-6 p-5 sm:p-8">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl">Paramètres</h1>
                <Link href="/" className="rounded-md bg-(--tonal-a10) px-4 py-2 text-sm hover:bg-(--tonal-a20)">
                    Retour aux projets
                </Link>
            </header>
            <SettingsScreen />
        </main>
    );
}
