import {
    autocompletion, insertCompletionText, pickedCompletion,
    type Completion, type CompletionContext,
} from "@codemirror/autocomplete";
import {EditorView} from "@codemirror/view";
import {getCardFields, getCards, type CardDto, type CardFieldDto} from "../cards/card.api";
import {findReferenceTarget, normalizeReferenceLabel, resolveCardField} from "./cardReferences";
import {markdownColorNames} from "./markdownElements";
import {displayCardField, parseReference} from "./references";

type ReferenceTarget = {uuid: string; title: string};

const fieldLabels = {CARD: "Carte", STRING: "Texte", NUMBER: "Nombre"};
const validLabel = /^[^[\]\t\r\n]+$/;
const referenceKinds: Completion[] = [
    {label: "page", type: "keyword", detail: "Page du projet", apply: "page["},
    {label: "card", type: "keyword", detail: "Fiche du projet", apply: "card["},
];

const completionTheme = EditorView.theme({
    ".cm-tooltip.cm-tooltip-autocomplete": {
        backgroundColor: "var(--panel)",
        color: "var(--text)",
        border: "1px solid var(--line)",
        borderRadius: "var(--radius-lg)",
        boxShadow: "0 12px 35px var(--shadow-color)",
        padding: "var(--space-1)",
    },
    ".cm-tooltip-autocomplete > ul": {
        fontFamily: "var(--font-sans)",
        fontSize: "var(--font-size-base)",
    },
    ".cm-tooltip-autocomplete > ul > li": {
        padding: "6px 8px",
        borderRadius: "var(--radius-sm)",
    },
    ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
        backgroundColor: "var(--hover)",
        color: "var(--text)",
    },
    ".cm-completionIcon": { color: "var(--accent)", opacity: "1" },
    ".cm-completionDetail": {
        color: "var(--muted)",
        fontSize: "var(--font-size-sm)",
        fontStyle: "normal",
    },
    ".cm-completionMatchedText": { color: "var(--accent)", textDecoration: "none", fontWeight: "650" },
});

function bracketCompletion(
    label: string,
    text: string,
    prefix: string,
    type: string,
    detail?: string,
): Completion {
    return {
        label, type, detail,
        apply(view, completion, from, to) {
            const lineEnd = view.state.doc.lineAt(to).to;
            const tail = prefix === "" ? /^[^[\]\t]*\]/.exec(view.state.sliceDoc(to, lineEnd)) : null;
            view.dispatch({
                ...insertCompletionText(view.state, prefix + text + "]", from, to + (tail?.[0].length ?? 0)),
                annotations: pickedCompletion.of(completion),
            });
        },
    };
}

const colorOptions = markdownColorNames.map(color => bracketCompletion(color, color, "", "constant"));

function targetOptions(items: readonly ReferenceTarget[], prefix: string, type: string) {
    const titleCounts = new Map<string, number>();
    const uuids = new Set<string>();
    for (const {title, uuid} of items) {
        const key = normalizeReferenceLabel(title);
        titleCounts.set(key, (titleCounts.get(key) ?? 0) + 1);
        uuids.add(uuid.toLowerCase());
    }

    return items.map(({title, uuid}) => {
        const key = normalizeReferenceLabel(title);
        const useTitle = key && validLabel.test(title) && titleCounts.get(key) === 1
            && (!uuids.has(key) || key === uuid.toLowerCase());
        return bracketCompletion(title || uuid, useTitle ? title : uuid, prefix, type, useTitle ? undefined : uuid);
    });
}

function fieldOptions(cards: readonly CardDto[], card: CardDto, definitions: readonly CardFieldDto[], prefix: string) {
    const names = new Map<string, {label: string; detail: string}>();
    for (const definition of definitions) {
        names.set(normalizeReferenceLabel(definition.field), {
            label: definition.field,
            detail: fieldLabels[definition.fieldType],
        });
    }
    for (const {key} of card.fieldValues ?? []) {
        const normalized = normalizeReferenceLabel(key);
        if (!names.has(normalized)) names.set(normalized, {label: key, detail: "Champ"});
    }
    for (const alias of ["name", "title"]) {
        if (!names.has(alias)) names.set(alias, {label: alias, detail: "Titre de la fiche"});
    }

    return Array.from(names.values()).flatMap(({label, detail}) => {
        if (!normalizeReferenceLabel(label) || !validLabel.test(label)) return [];
        const value = resolveCardField(cards, card, definitions, label);
        if (value === undefined) return [];
        return [typeof value === "string"
            ? bracketCompletion(label, label, prefix, "property", detail)
            : bracketCompletion(label, label, prefix, "class", detail + " · " + value.title)];
    });
}

export function referenceCompletion(
    projectUuid: string,
    getPages: () => readonly ReferenceTarget[],
    signal: AbortSignal,
) {
    let cardsRequest: Promise<CardDto[]> | undefined;
    const fieldRequests = new Map<string, Promise<CardFieldDto[] | undefined>>();

    function loadFields(typeUuid: string) {
        const existing = fieldRequests.get(typeUuid);
        if (existing) return existing;
        const request = getCardFields(projectUuid, typeUuid, signal).catch(() => undefined);
        fieldRequests.set(typeUuid, request);
        return request;
    }

    async function complete(context: CompletionContext) {
        if (context.state.readOnly || signal.aborted) return null;
        const line = context.state.doc.lineAt(context.pos);
        const before = line.text.slice(0, context.pos - line.from);
        const colorMatch = /:color\[([a-z]*)$/.exec(before);
        if (colorMatch) {
            return {from: context.pos - colorMatch[1].length, options: colorOptions, validFor: /^[a-z]*$/};
        }

        const fieldMatch = /(?<![\p{L}\p{N}_])(@card\[[^[\]]+\](?:\.\[[^[\]]+\])*)(\.|\.\[([^[\]]*))?$/u.exec(before);
        if (fieldMatch) {
            const [, raw, suffix, query = ""] = fieldMatch;
            const reference = parseReference(raw);
            if (!reference) return null;
            const cards = await (cardsRequest ??= getCards(projectUuid, {signal}).catch(() => []));
            let card = findReferenceTarget(cards, reference.target);
            for (const field of reference.fields) {
                if (!card || context.aborted) return null;
                const definitions = await loadFields(card.cardTypeUUID);
                const value = definitions && resolveCardField(cards, card, definitions, field);
                card = typeof value === "string" ? undefined : value;
            }
            if (!card || context.aborted) return null;
            const definitions = await loadFields(card.cardTypeUUID);
            if (context.aborted) return null;
            const prefix = suffix === undefined ? ".[" : suffix === "." ? "[" : "";
            const options = definitions ? fieldOptions(cards, card, definitions, prefix) : [];
            if (!before.slice(0, fieldMatch.index).trim()) {
                const embed = bracketCompletion(displayCardField, displayCardField, prefix, "property", "Afficher la description");
                return {from: context.pos - query.length, options: [embed, ...options.filter(option => option.label !== displayCardField)]};
            }
            return {from: context.pos - query.length, options};
        }

        const targetMatch = /(?<![\p{L}\p{N}_])@(page|card)(\[([^[\]]*))?$/u.exec(before);
        if (targetMatch) {
            const [, kind, opening, query = ""] = targetMatch;
            const targets = kind === "page" ? getPages()
                : await (cardsRequest ??= getCards(projectUuid, {signal}).catch(() => []));
            if (context.aborted) return null;
            return {
                from: context.pos - query.length,
                options: targetOptions(targets, opening ? "" : "[", kind === "card" ? "class" : "text"),
            };
        }

        const kindMatch = /(?<![\p{L}\p{N}_])@([a-z]*)$/iu.exec(before);
        return kindMatch ? {from: context.pos - kindMatch[1].length, options: referenceKinds} : null;
    }

    return [
        completionTheme,
        autocompletion({
            override: [complete],
            activateOnCompletion: completion => completion.type === "keyword" || completion.type === "class",
        }),
        EditorView.updateListener.of(update => {
            if (update.focusChanged && !update.view.hasFocus) {
                cardsRequest = undefined;
                fieldRequests.clear();
            }
        }),
    ];
}
