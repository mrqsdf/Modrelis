"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useApiFeedback } from "./ApiFeedback";

export default function ActionForm({
    label, action, children, resetOnSuccess = true, inlineFeedback = false,
    submitClassName = "rounded-md bg-(--primary-a10) px-4 py-2 text-white disabled:opacity-50",
}: {
    label: string;
    action: (form: FormData) => Promise<void>;
    children: ReactNode;
    resetOnSuccess?: boolean;
    submitClassName?: string;
    inlineFeedback?: boolean;
}) {
    const [pending, setPending] = useState(false);
    const [feedback, setFeedback] = useState<{ error: boolean; message: string }>();
    const { fail } = useApiFeedback();

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;
        const form = event.currentTarget;
        const data = new FormData(form);
        setPending(true);
        if (inlineFeedback) setFeedback(undefined);
        try {
            await action(data);
            if (resetOnSuccess) form.reset();
            if (inlineFeedback) setFeedback({ error: false, message: "Enregistré." });
        } catch (error) {
            if (inlineFeedback) {
                setFeedback({ error: true, message: error instanceof Error ? error.message : "Une erreur est survenue." });
            } else fail(error);
        } finally {
            setPending(false);
        }
    }

    return (
        <form method="post" onSubmit={submit}>
            <fieldset disabled={pending} className="space-y-3">
                {children}
                <button className={submitClassName}
                        type="submit">{pending ? "En cours…" : label}</button>
            </fieldset>
            {feedback && <p className={feedback.error ? "field-error mt-2" : "mt-2 text-sm text-(--success)"}
                            role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
        </form>
    );
}
