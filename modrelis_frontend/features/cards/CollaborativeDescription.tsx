"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { startCompletion } from "@codemirror/autocomplete";
import { yCollab, yUndoManagerKeymap } from "y-codemirror.next";
import * as Y from "yjs";
import documentStyles from "../markdown/Document.module.css";
import { ProjectMarkdownPreview } from "../markdown/ProjectMarkdownPreview";
import MarkdownToolbar, { type MarkdownToolbarAnchor } from "../markdown/MarkdownToolbar";
import { referenceCompletion } from "../markdown/referenceCompletion";
import { useProjectPages } from "../pages/ProjectPages";
import ContextMenu, { useContextMenu } from "../ui/ContextMenu";
import Icon from "../ui/Icon";
import { useApiFeedback } from "../ApiFeedback";

type Props = {
    projectUuid: string;
    kind: "projects" | "card-types" | "cards" | "pages";
    entityUuid?: string;
    label: string;
    initialDescription?: string | null;
    onTitleChanged?: (title: string) => void;
    onDescriptionSaved?: (description: string) => void;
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
}, { dark: true });

export function CollaborativeDescription({
    projectUuid, kind, entityUuid, label, initialDescription, onTitleChanged, onDescriptionSaved, onFieldsChanged, children,
}: Props) {
    const container = useRef<HTMLDivElement>(null);
    const [status, setStatus] = useState("Connexion…");
    const [canEdit, setCanEdit] = useState(false);
    const [ready, setReady] = useState(false);
    const editorView = useRef<EditorView | null>(null);
    const [editing, setEditing] = useState(false);
    const [toolbar, setToolbar] = useState<MarkdownToolbarAnchor | null>(null);
    const pendingClick = useRef<{x: number; y: number} | null>(null);
    const [previewSource, setPreviewSource] = useState("");
    const workspace = useProjectPages();
    const editorMenu = useContextMenu();
    const [selectedText, setSelectedText] = useState("");
    const { succeed, fail } = useApiFeedback();

    const isDocument = kind === "projects" || kind === "pages";
    const showSource = editing && canEdit;
    const source = ready ? previewSource : initialDescription ?? "";
    const [values, setValues] = useState<ReadonlyMap<string, string>>(() => new Map());
    const [setValue, setValueWriter] = useState<DocumentControls["setValue"]>(() => () => {});
    const refreshFields = useEffectEvent((signal: AbortSignal) => onFieldsChanged?.(signal));
    const changeTitle = useEffectEvent((title: string) => onTitleChanged?.(title));
    const saveDescription = useEffectEvent((description: string) => onDescriptionSaved?.(description));
    const getReferencePages = useEffectEvent(() =>
        workspace?.projectUuid === projectUuid ? workspace.index?.pages ?? [] : [],
    );

    useEffect(() => {
        const parent = container.current;
        if (!parent) return;

        const scheme = window.location.protocol === "https:" ? "wss:" : "ws:";
        const devUrl = process.env.NODE_ENV === "development" ? process.env.NEXT_PUBLIC_WS_URL : undefined;
        const base = (devUrl ?? `${scheme}//${window.location.host}`).replace(/\/$/, "");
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
                    case "saved":
                        if (unacknowledged === 0) {
                            if (view) saveDescription(text.toString());
                            if (writable) setStatus("Enregistré");
                        }
                        break;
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
            saveDescription(text.toString());

            view = new EditorView({
                parent,
                state: EditorState.create({
                    doc: text.toString(),
                    extensions: [
                        // Keep CodeMirror offsets aligned with Y.Text when stored Markdown contains CRLF.
                        EditorState.lineSeparator.of("\n"),
                        EditorView.lineWrapping,
                        EditorView.contentAttributes.of({"aria-label": label}),
                        descriptionStyle,
                        editMode.of(EditorState.readOnly.of(!writable)),
                        yCollab(text, null),
                        referenceCompletion(projectUuid, () => getReferencePages(), completionRequests.signal),
                        EditorView.updateListener.of(update => {
                            if (update.docChanged) setToolbar(null);
                        }),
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
            setToolbar(null);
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
        const view = editorView.current;
        if (!showSource || !view) return;
        view.requestMeasure();
        view.focus();
        const click = pendingClick.current;
        pendingClick.current = null;
        if (!click) return;
        const frame = requestAnimationFrame(() => {
            const position = view.posAtCoords(click, false);
            if (position !== null) view.dispatch({selection: {anchor: position}});
            setToolbar({view, ...click});
        });
        return () => cancelAnimationFrame(frame);
    }, [showSource]);

    function insertReference(prefix: string) {
        const view = editorView.current;
        if (!view || view.state.readOnly) return;
        view.focus();
        editorMenu.close();
        view.dispatch(view.state.replaceSelection(prefix));
        startCompletion(view);
    }

    function insertMarkdown(format: (selection: string) => string) {
        const view = editorView.current;
        if (!view || view.state.readOnly) return;
        const {from, to} = view.state.selection.main;
        view.focus();
        editorMenu.close();
        view.dispatch(view.state.replaceSelection(format(view.state.sliceDoc(from, to))));
    }

    function toggleTask(from: number, to: number, checked: boolean) {
        const view = editorView.current;
        if (!canEdit || !view || view.state.readOnly || view.state.doc.toString() !== source) return;
        view.dispatch({changes: {from, to, insert: checked ? "x" : " "}, userEvent: "input"});
    }

    return (
        <div className="space-y-4">
            {children?.({values, writable: canEdit, setValue})}
            <section className="space-y-2" aria-label={label}>
                {!isDocument && <p>{label}</p>}

                <div hidden={!showSource} onBlur={event => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                        setToolbar(null);
                        setEditing(false);
                    }
                }}>
                    <div ref={container} className={documentStyles.source}
                         onPointerDown={() => setToolbar(null)}
                         onPointerUp={event => {
                             const view = editorView.current;
                             if (!view || view.state.readOnly || event.button !== 0 || !view.contentDOM.contains(event.target as Node)) return;
                             const {clientX: x, clientY: y} = event;
                             // CodeMirror finishes updating the selection in its native mouseup handler.
                             window.setTimeout(() => {
                                 if (editorView.current === view && view.hasFocus) setToolbar({view, x, y});
                             }, 0);
                         }}
                         onWheel={() => setToolbar(null)}
                         onKeyDown={event => {
                             const view = editorView.current;
                             if (event.altKey && event.key === "F10" && view && !view.state.readOnly) {
                                 event.preventDefault();
                                 const position = view.coordsAtPos(view.state.selection.main.head);
                                 if (position) setToolbar({view, x: position.left, y: position.top, keyboard: true});
                             } else if (event.key !== "Tab") {
                                 setToolbar(null);
                             }
                         }}
                         onContextMenu={event => {
                             setToolbar(null);
                             const state = editorView.current?.state;
                             setSelectedText(state?.selection.ranges.map(range => state.sliceDoc(range.from, range.to))
                                 .filter(Boolean).join("\n") ?? "");
                             editorMenu.onContextMenu(event);
                         }}/>
                    {showSource && toolbar && (
                        <MarkdownToolbar anchor={toolbar} dismiss={() => setToolbar(null)}/>
                    )}
                    <ContextMenu menu={editorMenu} label="Menu de l’éditeur" trigger={false}>
                        <button className="workspace-nav" type="button" disabled={!selectedText} onClick={async () => {
                            editorMenu.close();
                            try {
                                await navigator.clipboard.writeText(selectedText);
                                succeed("Texte copié.");
                            } catch (error) {
                                fail(error);
                            }
                        }}><Icon name="copy" /> Copier le texte sélectionné</button>
                        <button className="workspace-nav" type="button" onClick={() => insertReference("@card[")}>
                            <Icon name="cards" /> Insérer une référence de fiche
                        </button>
                        <button className="workspace-nav" type="button" onClick={() => insertReference("@page[")}>
                            <Icon name="file" /> Insérer une référence de page
                        </button>
                        <button className="workspace-nav" type="button"
                                onClick={() => insertMarkdown(text => `\n\n#### ${text || "Titre"}\n\n`)}>
                            Titre de niveau 4
                        </button>
                        <button className="workspace-nav" type="button"
                                onClick={() => insertMarkdown(text => `:color[red]{${text || "Texte"}}`)}>
                            Texte en couleur
                        </button>
                        <button className="workspace-nav" type="button"
                                onClick={() => insertMarkdown(text => `\n\n:::details Titre\n\n${text || "Contenu"}\n\n:::\n\n`)}>
                            Bloc repliable
                        </button>
                    </ContextMenu>
                </div>

                <div
                    hidden={showSource}
                    tabIndex={canEdit ? 0 : undefined}
                    role="group"
                    aria-label={canEdit ? `${label} — Entrée pour modifier` : undefined}
                    className={`${documentStyles.preview} ${canEdit ? "cursor-text" : ""}`}
                    onClick={event => {
                        if (canEdit && event.target instanceof Element
                            && !event.target.closest("a, input, button, summary")) {
                            if (event.detail > 0) pendingClick.current = {x: event.clientX, y: event.clientY};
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
                    {!source && canEdit
                        ? <p className={documentStyles.meta}>Cliquez pour écrire en Markdown.</p>
                        : <ProjectMarkdownPreview source={source} onTaskToggle={canEdit ? toggleTask : undefined}/>}
                </div>

                <p className={documentStyles.meta} role="status">{status}</p>
            </section>
        </div>
    );
}

export function CollaborativeTitle({id, value, setValue, label, maxLength, className, disabled, hideLabel}: {
    id?: string;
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
            <input id={id} className={className} value={draft ?? value} maxLength={maxLength} disabled={disabled}
                   onChange={event => {
                       const next = event.target.value;
                       setDraft(next);
                       if (next.trim()) setValue(next);
                   }}
                   onBlur={() => setDraft(null)}/>
        </label>
    );
}
