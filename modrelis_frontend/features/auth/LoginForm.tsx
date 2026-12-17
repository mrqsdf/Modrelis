"use client";

import { useState, type FormEvent } from "react";
import { ApiRequestError } from "@/features/response.api";
import { login } from "@/features/session.api";
import TextField from "@/features/ui/TextField";

export default function LoginForm() {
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
        <form method="post" onSubmit={handleSubmit} aria-busy={pending}>
            <fieldset disabled={pending} aria-label="Identifiants de connexion">
                <TextField label="Adresse e-mail" name="email" type="email" autoComplete="username"
                           placeholder="vous@exemple.com" required />
                <TextField label="Mot de passe" name="password" type="password" autoComplete="current-password"
                           placeholder="••••••••••••" required />
                {error && <p role="alert" className="field-error mb-3">{error}</p>}
                <button type="submit" className="btn btn--primary">
                    {pending ? "Connexion…" : "Se connecter"}
                </button>
            </fieldset>
        </form>
    );
}
