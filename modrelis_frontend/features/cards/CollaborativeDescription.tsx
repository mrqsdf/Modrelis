"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { yCollab, yUndoManagerKeymap } from "y-codemirror.next";
import * as Y from "yjs";
import { ProjectMarkdownPreview } from "../markdown/ProjectMarkdownPreview";
import { referenceCompletion } from "../markdown/referenceCompletion";
import { useProjectPages } from "../pages/ProjectPages";

type Props = {
    projectUuid: string;
    kind: "projects" | "card-types" | "cards" | "pages";
    entityUuid?: string;
    label: string;
    initialDescription?: string | null;
    onTitleChanged?: (title: string) => void;
    onFieldsChanged?: (signal: AbortSignal) => Promise<void>;
    children?: (document: DocumentControls) => ReactNode;
};

type DocumentControls = {
    values: ReadonlyMap<string, string>;
    writable: boolean;
    setValue: (key: string, value: string) => void;
};

const descriptionStyle = EditorView.theme({
    "&": { minHeight: "8rem", width: "100%" },
    "&.cm-focused": { outline: "none" },
    ".cm-scroller": { fontFamily: "inherit", lineHeight: "inherit" },
    ".cm-content": { minHeight: "8rem", padding: "1rem 0", caretColor: "currentColor" },
    ".cm-line": { padding: "0 1rem" },
    ".cm-tooltip.cm-tooltip-autocomplete": {
        backgroundColor: "var(--tonal-a10)",
        borderColor: "var(--tonal-a40)",
        borderRadius: "0.5rem",
    },
    ".cm-tooltip-autocomplete > ul": { fontFamily: "inherit" },
    ".cm-tooltip-autocomplete ul li[aria-selected]": {
        backgroundColor: "var(--primary-a30)",
    },
}, { dark: true });

export function CollaborativeDescription({
    projectUuid, kind, entityUuid, label, initialDescription, onTitleChanged, onFieldsChanged, children,
}: Props) {
    const container = useRef<HTMLDivElement>(null);
    const [status, setStatus] = useState("Connexion…");
    const [canEdit, setCanEdit] = useState(false);
    const [ready, setReady] = useState(false);
    const editorView = useRef<EditorView | null>(null);
    const [editing, setEditing] = useState(false);
    const [previewSource, setPreviewSource] = useState("");
    const workspace = useProjectPages();

    const showSource = editing && canEdit;
    const [values, setValues] = useState<ReadonlyMap<string, string>>(() => new Map());
    const [setValue, setValueWriter] = useState<DocumentControls["setValue"]>(() => () => {});
    const refreshFields = useEffectEvent((signal: AbortSignal) => onFieldsChanged?.(signal));
    const changeTitle = useEffectEvent((title: string) => onTitleChanged?.(title));
    const getReferencePages = useEffectEvent(() =>
        workspace?.projectUuid === projectUuid ? workspace.index?.pages ?? [] : [],
    );

    useEffect(() => {
        const parent = container.current;
        if (!parent) return;

        const scheme = window.location.protocol === "https:" ? "wss:" : "ws:";
        const base = (process.env.NEXT_PUBLIC_WS_URL ?? `${scheme}//${window.location.host}`).replace(/\/$/, "");
        const endpoint = `/ws/${kind}/${encodeURIComponent(projectUuid)}`
            + (entityUuid ? `/${encodeURIComponent(entityUuid)}` : "");
        const socket = new WebSocket(`${base}${endpoint}`);
        socket.binaryType = "arraybuffer";
        const completionRequests = new AbortController();

        const doc = new Y.Doc();
        const text = doc.getText("description");
        function syncPreview() {
            setPreviewSource(text.toString());
        }

        text.observe(syncPreview);
        const map = kind === "projects" ? null : doc.getMap<string>("values");
        const remote = {};
        const editMode = new Compartment();
        let writable = false;
        let active = true;
        let view: EditorView | undefined;
        let fieldsRequest: AbortController | undefined;
        let unacknowledged = 0;

        function refresh() {
            fieldsRequest?.abort();
            const controller = new AbortController();
            fieldsRequest = controller;
            void refreshFields(controller.signal)?.catch(() => {
                if (!controller.signal.aborted) setStatus("Impossible d’actualiser les champs.");
            });
        }

        function receiveValues(event: Y.YMapEvent<string>) {
            if (map) setValues(new Map(map.entries()));
            const title = map?.get("title");
            if (title && event.keysChanged.has("title")) changeTitle(title);
        }

        map?.observe(receiveValues);
        function sendUpdate(update: Uint8Array, origin: unknown) {
            if (origin !== remote && writable && socket.readyState === WebSocket.OPEN) {
                unacknowledged++;
                setStatus("En attente de sauvegarde…");
                socket.send(Uint8Array.from(update).buffer);
            }
        }

        doc.on("update", sendUpdate);

        socket.onmessage = event => {
            if (typeof event.data === "string") {
                switch (event.data) {
                    case "write": writable = true; break;
                    case "read": writable = false; break;
                    case "pending": if (writable) setStatus("En attente de sauvegarde…"); break;
                    case "saved": if (writable && unacknowledged === 0) setStatus("Enregistré"); break;
                    case "save-error": if (writable) setStatus("Sauvegarde en attente. Nouvelle tentative automatique."); break;
                    case "fields-changed": refresh(); break;
                    default:
                        if (event.data === "accepted") unacknowledged = Math.max(0, unacknowledged - 1);
                }
                return;
            }

            Y.applyUpdate(doc, new Uint8Array(event.data), remote);
            if (view) return;
            syncPreview();

            view = new EditorView({
                parent,
                state: EditorState.create({
                    doc: text.toString(),
                    extensions: [
                        EditorView.lineWrapping,
                        EditorView.contentAttributes.of({"aria-label": label}),
                        descriptionStyle,
                        editMode.of(EditorState.readOnly.of(!writable)),
                        yCollab(text, null),
                        referenceCompletion(projectUuid, () => getReferencePages(), completionRequests.signal),
                        keymap.of(yUndoManagerKeymap),
                    ],
                }),
            });
            editorView.current = view;
            setValueWriter(() => (key: string, value: string) => {
                if (writable && socket.readyState === WebSocket.OPEN && map?.get(key) !== value) {
                    map?.set(key, value);
                }
            });
            setCanEdit(writable);
            setReady(true);
            setStatus(writable ? "Sauvegarde automatique" : "Lecture seule");
            refresh();
        };

        socket.onclose = () => {
            if (!active) return;

            writable = false;
            setCanEdit(false);
            view?.dispatch({
                effects: editMode.reconfigure(EditorState.readOnly.of(true)),
            });
            setStatus(view ? "Connexion fermée. Recharge la page." : "Accès au document indisponible.");
        };

        return () => {
            active = false;
            fieldsRequest?.abort();
            completionRequests.abort();
            socket.onmessage = null;
            socket.close();
            doc.off("update", sendUpdate);
            view?.destroy();
            text.unobserve(syncPreview);
            editorView.current = null;
            doc.destroy();
        };
    }, [projectUuid, kind, entityUuid, label]);

    useEffect(() => {
        if (showSource) {
            editorView.current?.requestMeasure();
            editorView.current?.focus();
        }
    }, [showSource]);

    return (
        <div className="space-y-4">
            {children?.({values, writable: canEdit, setValue})}
            <section className="space-y-2" aria-label={label}>
                <p>{label}</p>

                <div
                    ref={container}
                    hidden={!showSource}
                    onBlur={event => {
                        if (!event.currentTarget.contains(event.relatedTarget)) setEditing(false);
                    }}
                    className="min-h-32 w-full resize-y overflow-auto rounded-[10px] bg-(--tonal-a10)
                   text-zinc-100 focus-within:ring-1 focus-within:ring-current"
                />

                <div
                    hidden={showSource}
                    tabIndex={canEdit ? 0 : undefined}
                    role="group"
                    aria-label={canEdit ? `${label} — Entrée pour modifier` : undefined}
                    className={`min-h-32 rounded-[10px] bg-(--tonal-a10) p-4 ${canEdit ? "cursor-text" : ""}`}
                    onClick={event => {
                        if (canEdit && event.target instanceof Element && !event.target.closest("a")) {
                            setEditing(true);
                        }
                    }}
                    onKeyDown={event => {
                        if (canEdit && event.target === event.currentTarget && event.key === "Enter") {
                            event.preventDefault();
                            setEditing(true);
                        }
                    }}
                >
                    <ProjectMarkdownPreview source={ready ? previewSource : initialDescription ?? ""}/>
                </div>

                <p className="text-sm text-zinc-400" role="status">{status}</p>
            </section>
        </div>
    );
}

export function CollaborativeTitle({value, setValue, label, maxLength, className, disabled, hideLabel}: {
    value: string;
    setValue: (value: string) => void;
    label: string;
    maxLength: number;
    className: string;
    disabled: boolean;
    hideLabel?: boolean;
}) {
    const [draft, setDraft] = useState<string | null>(null);
    return (
        <label className="block space-y-2">
            <span className={hideLabel ? "sr-only" : undefined}>{label}</span>
            <input className={className} value={draft ?? value} maxLength={maxLength} disabled={disabled}
                   onChange={event => {
                       const next = event.target.value;
                       setDraft(next);
                       if (next.trim()) setValue(next);
                   }}
                   onBlur={() => setDraft(null)}/>
        </label>
    );
}
