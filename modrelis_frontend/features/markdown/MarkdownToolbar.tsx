"use client";

import {useLayoutEffect, useRef, useState, type FormEvent} from "react";
import {startCompletion} from "@codemirror/autocomplete";
import type {ChangeSpec} from "@codemirror/state";
import type {EditorView} from "@codemirror/view";
import {markdownColorNames, markdownColors} from "./markdownElements";
import styles from "./MarkdownToolbar.module.css";

export type MarkdownToolbarAnchor = {
    view: EditorView;
    x: number;
    y: number;
    keyboard?: boolean;
};

const colorLabels = {red: "Rouge", green: "Vert", blue: "Bleu", orange: "Orange", purple: "Violet"};
const inlineActions = [
    {label: "Gras", symbol: "G", style: styles.bold, open: "**", close: "**"},
    {label: "Italique", symbol: "I", style: styles.italic, open: "*", close: "*"},
    {label: "Barré", symbol: "B", style: styles.strike, open: "~~", close: "~~"},
    {label: "Souligné", symbol: "S", style: styles.underline, open: ":u{", close: "}"},
];

function formatSelection(view: EditorView, open: string, close: string) {
    const text = view.state.sliceDoc(view.state.selection.main.from, view.state.selection.main.to);
    const formatted = text.split("\n").map(line =>
        line.replace(/^(\s*)(\S(?:.*\S)?)(\s*)$/, (_, before, content, after) => before + open + content + close + after),
    ).join("\n");
    if (text !== formatted) view.dispatch({...view.state.replaceSelection(formatted), userEvent: "input"});
}

function setHeading(view: EditorView, level: number) {
    const {from, to} = view.state.selection.main;
    const first = view.state.doc.lineAt(from).number;
    const last = view.state.doc.lineAt(to > from ? to - 1 : to).number;
    const changes: ChangeSpec[] = [];
    let cursor: number | undefined;
    for (let number = first; number <= last; number++) {
        const line = view.state.doc.line(number);
        const prefix = /^ {0,3}(?:#{1,6}(?:[ \t]+|$))?/.exec(line.text)?.[0] ?? "";
        const indent = /^ */.exec(prefix)?.[0] ?? "";
        const insert = indent + "#".repeat(level) + " ";
        changes.push({from: line.from, to: line.from + prefix.length, insert});
        if (from === to && from <= line.from + prefix.length) cursor = line.from + insert.length;
    }
    view.dispatch({changes, selection: cursor === undefined ? undefined : {anchor: cursor}, userEvent: "input"});
}

function insertBlock(view: EditorView, block: string, placeholder: string) {
    const {from, to} = view.state.selection.main;
    const before = view.state.sliceDoc(Math.max(0, from - 4), from);
    const after = view.state.sliceDoc(to, Math.min(view.state.doc.length, to + 4));
    const left = !before || /\r?\n\r?\n$/.test(before) ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const right = !after || /^(?:\r?\n){2}/.test(after) ? "" : /^\r?\n/.test(after) ? "\n" : "\n\n";
    const start = from + left.length + block.indexOf(placeholder);
    view.dispatch({
        changes: {from, to, insert: left + block + right},
        selection: {anchor: start, head: start + placeholder.length},
        userEvent: "input",
    });
}

// Leave space for Yjs metadata in the server's 64 KiB limit for one update.
const tableTextBudget = 60 * 1024;

export default function MarkdownToolbar({anchor, dismiss}: {anchor: MarkdownToolbarAnchor; dismiss: () => void}) {
    const {view, x, y, keyboard} = anchor;
    const popover = useRef<HTMLDivElement>(null);
    const [panel, setPanel] = useState<"heading" | "color" | "table">();
    const [tableTooLarge, setTableTooLarge] = useState(false);
    const hasSelection = !view.state.selection.main.empty;

    useLayoutEffect(() => {
        const element = popover.current;
        if (!element) return;
        element.showPopover();

        function position() {
            if (!element) return;
            const {width, height} = element.getBoundingClientRect();
            const left = Math.max(8, Math.min(x - width / 2, window.innerWidth - width - 8));
            const top = y - height - 10 >= 8 ? y - height - 10 : y + 10;
            element.style.left = `${left}px`;
            element.style.top = `${Math.max(8, Math.min(top, window.innerHeight - height - 8))}px`;
        }

        position();
        const observer = new ResizeObserver(position);
        observer.observe(element);
        window.addEventListener("resize", position);
        if (keyboard) element.querySelector("button")?.focus({preventScroll: true});
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", position);
            element.hidePopover();
        };
    }, [x, y, keyboard]);

    function run(action: () => void) {
        if (!view.state.readOnly) {
            view.focus();
            action();
        }
        dismiss();
    }

    function insertReference(kind: "card" | "page") {
        run(() => {
            view.dispatch({...view.state.replaceSelection(`@${kind}[`), userEvent: "input"});
            startCompletion(view);
        });
    }

    function insertTable(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const columns = Number(form.get("columns"));
        const rows = Number(form.get("rows"));
        const estimatedLength = columns * (3 * rows + String(columns).length + 17) + 2 * rows;
        if (!Number.isSafeInteger(columns) || columns < 1 || !Number.isSafeInteger(rows) || rows < 1
            || estimatedLength > tableTextBudget) {
            setTableTooLarge(true);
            return;
        }

        const row = (cells: string[]) => `| ${cells.join(" | ")} |`;
        const header = row(Array.from({length: columns}, (_, index) => `Colonne ${index + 1}`));
        const divider = row(Array<string>(columns).fill("---"));
        const blank = row(Array<string>(columns).fill(""));
        run(() => insertBlock(view, [header, divider, ...Array<string>(rows).fill(blank)].join("\n"), "Colonne 1"));
    }

    return (
        <div ref={popover} popover="manual" role="group" aria-label="Raccourcis Markdown" className={styles.popup}
             onKeyDown={event => {
                 if (event.key !== "Escape") return;
                 event.preventDefault();
                 event.stopPropagation();
                 view.focus();
                 dismiss();
             }}>
            <div className={styles.actions}>
                {hasSelection && inlineActions.map(({label, symbol, style, open, close}) => (
                    <button key={label} type="button" className={style} aria-label={label} title={label}
                            onClick={() => run(() => formatSelection(view, open, close))}>{symbol}</button>
                ))}
                <button type="button" aria-expanded={panel === "heading"}
                        onClick={() => setPanel(panel === "heading" ? undefined : "heading")}>Titre</button>
                {hasSelection ? (
                    <button type="button" aria-expanded={panel === "color"}
                            onClick={() => setPanel(panel === "color" ? undefined : "color")}>Couleur</button>
                ) : (
                    <>
                        <button type="button"
                                onClick={() => run(() => insertBlock(view, ":::details Titre\n\nContenu\n\n:::", "Titre"))}>
                            Bloc repliable
                        </button>
                        <button type="button" onClick={() => insertReference("card")}>Réf. fiche</button>
                        <button type="button" onClick={() => insertReference("page")}>Réf. page</button>
                        <button type="button" aria-expanded={panel === "table"}
                                onClick={() => setPanel(panel === "table" ? undefined : "table")}>Tableau</button>
                    </>
                )}
            </div>
            {panel === "heading" && (
                <div className={styles.options} role="group" aria-label="Niveau de titre">
                    {[1, 2, 3, 4].map(level => (
                        <button key={level} type="button" aria-label={`Titre de niveau ${level}`}
                                onClick={() => run(() => setHeading(view, level))}>H{level}</button>
                    ))}
                </div>
            )}
            {panel === "color" && (
                <div className={styles.options} role="group" aria-label="Palette de couleurs">
                    {markdownColorNames.map(color => (
                        <button key={color} type="button" title={colorLabels[color]} aria-label={colorLabels[color]}
                                onClick={() => run(() => formatSelection(view, `:color[${color}]{`, "}"))}>
                            <span className={styles.swatch} style={{backgroundColor: `var(${markdownColors[color]})`}}/>
                        </button>
                    ))}
                </div>
            )}
            {panel === "table" && (
                <form className={styles.options} onSubmit={insertTable} onChange={() => setTableTooLarge(false)}>
                    <label>Colonnes<input name="columns" type="number" defaultValue={3} min={1} required/></label>
                    <label>Lignes de données<input name="rows" type="number" defaultValue={2} min={1} required/></label>
                    <button type="submit">Insérer</button>
                    {tableTooLarge && <p className={styles.error} role="alert">Ce tableau dépasse la taille maximale d’une insertion.</p>}
                </form>
            )}
        </div>
    );
}
