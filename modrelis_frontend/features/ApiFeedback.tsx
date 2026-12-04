"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiRequestError, type ApiResponse } from "./response.api";

const styles = {
    success: "border-(--sucess-a20) bg-(--sucess-a0)",
    warning: "border-(--warn-a20) bg-(--warn-a0)",
    danger: "border-(--danger-a20) bg-(--danger-a0)",
    info: "border-(--info-a20) bg-(--info-a0)",
};

type Tone = keyof typeof styles;
type Notice = { tone: Tone; message: string; code?: string };
const FeedbackContext = createContext<((notice: Notice) => void) | null>(null);

export function ApiFeedbackProvider({ children }: { children: ReactNode }) {
    const [notices, setNotices] = useState<(Notice & { id: number })[]>([]);
    const lastId = useRef(0);

    const dismiss = useCallback((id: number) => {
        setNotices(items => items.filter(item => item.id !== id));
    }, []);

    const show = useCallback((notice: Notice) => {
        const id = ++lastId.current;
        setNotices(items => [...items.slice(-2), { ...notice, id }]);
    }, []);

    return (
        <FeedbackContext.Provider value={show}>
            {children}
            <div className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-88">
                {notices.map(notice => <FeedbackNotice key={notice.id} notice={notice} dismiss={dismiss} />)}
            </div>
        </FeedbackContext.Provider>
    );
}

function FeedbackNotice({ notice, dismiss }: {
    notice: Notice & { id: number };
    dismiss: (id: number) => void;
}) {
    const { id, tone, code, message } = notice;
    useEffect(() => {
        if (tone === "warning" || tone === "danger") return;
        const timeout = window.setTimeout(() => dismiss(id), 5000);
        return () => window.clearTimeout(timeout);
    }, [dismiss, id, tone]);

    return (
        <div className={`pointer-events-auto flex w-full items-start gap-3 rounded-xl border p-3 text-(--text-white-a0) shadow-lg ${styles[tone]}`}>
            <div className="min-w-0 flex-1 wrap-break-word text-sm" role={tone === "danger" || tone === "warning" ? "alert" : "status"}>
                <p>{message}</p>
                {code && <p className="mt-1 text-xs text-(--text-white-a10)">{code}</p>}
            </div>
            <button type="button" className="rounded px-2 text-lg leading-5 focus-visible:outline"
                    aria-label="Fermer la notification" onClick={() => dismiss(id)}>×</button>
        </div>
    );
}

export function useApiFeedback() {
    const show = useContext(FeedbackContext);

    return {
        succeed(message: string) {
            show?.({ tone: "success", message });
        },
        async confirm<T>(operation: Promise<ApiResponse<T>>) {
            const response = await operation;
            show?.({ tone: "success", message: response.description, code: response.code });
            return response.data;
        },
        fail(error: unknown) {
            if (error instanceof ApiRequestError) {
                const tone = [400, 409, 422].includes(error.status) ? "warning" : "danger";
                show?.({ tone, message: error.message, code: error.response?.code });
                return;
            }
            show?.({ tone: "danger", message: error instanceof Error ? error.message : "Une erreur est survenue." });
        },
    };
}
