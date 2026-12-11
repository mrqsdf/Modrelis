"use client";

import { useState, type FormEvent } from "react";
import { ApiRequestError } from "@/features/response.api";
import { login } from "@/features/session.api";

const input = "w-full rounded-[10px] border border-white/15 bg-(--tonal-a0) px-4 py-3 focus-visible:outline-2 focus-visible:outline-(--primary-a50)";

export default function LoginPage() {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string>();

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;

        const data = new FormData(event.currentTarget);
        setPending(true);
        setError(undefined);

        try {
            await login(String(data.get("email")).trim(), String(data.get("password")));
            window.location.replace("/");
        } catch (error) {
            setError(error instanceof ApiRequestError && error.status === 401
                ? "L’adresse e-mail ou le mot de passe est incorrect."
                : "Connexion impossible. Réessaie dans un instant.");
            setPending(false);
        }
    }

    return (
        <main className="grid min-h-dvh place-items-center px-5 py-10 sm:px-8">
            <section className="w-full max-w-md space-y-6 rounded-2xl border border-white/15 bg-(--tonal-a10) p-6 sm:p-8"
                     aria-labelledby="login-title">
                <header className="space-y-2">
                    <p className="text-sm font-medium text-(--primary-a70)">Modrelis</p>
                    <h1 id="login-title" className="text-2xl">Connexion</h1>
                </header>
                <form method="post" onSubmit={handleSubmit} aria-busy={pending}>
                    <fieldset disabled={pending} className="space-y-5">
                        <label className="block space-y-2 text-sm">
                            <span>Adresse e-mail</span>
                            <input name="email" type="email" autoComplete="username" required className={input}/>
                        </label>
                        <label className="block space-y-2 text-sm">
                            <span>Mot de passe</span>
                            <input name="password" type="password" autoComplete="current-password" required className={input}/>
                        </label>
                        {error && <p role="alert" className="rounded-md bg-(--danger-a0) px-4 py-3 text-sm text-red-200">{error}</p>}
                        <button type="submit"
                                className="w-full rounded-md bg-(--primary-a10) px-4 py-3 text-sm text-white hover:bg-(--primary-a20) focus-visible:outline-2 focus-visible:outline-(--primary-a50) disabled:opacity-50">
                            {pending ? "Connexion…" : "Se connecter"}
                        </button>
                    </fieldset>
                </form>
            </section>
        </main>
    );
}
