"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

export default function Modal({ title, children, dismiss, busy = false }: {
    title: string;
    children: ReactNode;
    dismiss: () => void;
    busy?: boolean;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const label = useId();

    useLayoutEffect(() => {
        const dialog = ref.current;
        dialog?.showModal();
        return () => dialog?.close();
    }, []);

    return (
        <dialog ref={ref} className="dialog workspace-dialog" aria-labelledby={label} onCancel={event => {
            event.preventDefault();
            if (!busy) dismiss();
        }}>
            <h2 id={label}>{title}</h2>
            {children}
        </dialog>
    );
}
