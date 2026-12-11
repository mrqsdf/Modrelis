"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useApiFeedback } from "./ApiFeedback";

export default function ActionForm({ label, action, children, resetOnSuccess = true }: {
    label: string;
    action: (form: FormData) => Promise<void>;
    children: ReactNode;
    resetOnSuccess?: boolean;
}) {
    const [pending, setPending] = useState(false);
    const { fail } = useApiFeedback();

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending) return;
        const form = event.currentTarget;
        const data = new FormData(form);
        setPending(true);
        try {
            await action(data);
            if (resetOnSuccess) form.reset();
        } catch (error) {
            fail(error);
        } finally {
            setPending(false);
        }
    }

    return (
        <form method="post" onSubmit={submit}>
            <fieldset disabled={pending} className="space-y-3">
                {children}
                <button className="rounded-md bg-(--primary-a10) px-4 py-2 text-white disabled:opacity-50"
                        type="submit">{pending ? "En cours…" : label}</button>
            </fieldset>
        </form>
    );
}
