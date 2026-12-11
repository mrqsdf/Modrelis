import * as Y from "yjs";

function decode(hex) {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return bytes;
}

function encode(bytes) {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

function snapshot(doc, text, withValues) {
    const state = Y.encodeStateAsUpdate(doc);
    if (state.length > 524288 || text.length > 32768) {
        throw new Error("Document trop volumineux");
    }
    const values = withValues ? doc.getMap("values").toJSON() : {};
    for (const [key, value] of Object.entries(values)) {
        if ((key !== "title" && !key.startsWith("field:")) ||
            typeof value !== "string" || key.length > 1024 || value.length > 32768) {
            throw new Error("Valeur de champ invalide");
        }
    }
    return {state: encode(state), text, values: JSON.stringify(values)};
}

export function create(description, initialValues, titleLimit) {
    const doc = new Y.Doc();
    const text = doc.getText("description");
    if (description) text.insert(0, description.replace(/\r\n?/g, "\n"));
    if (titleLimit) {
        const values = doc.getMap("values");
        for (const [key, value] of Object.entries(JSON.parse(initialValues))) values.set(key, value);
    }
    return snapshot(doc, text.toString(), titleLimit > 0);
}

export function apply(previous, patch, titleLimit, includeFields) {
    const doc = new Y.Doc();
    const text = doc.getText("description");
    const values = titleLimit ? doc.getMap("values") : null;
    Y.applyUpdate(doc, decode(previous));
    Y.applyUpdate(doc, decode(patch));
    if (doc.share.size !== (values ? 2 : 1) ||
        text.toDelta().some(part => typeof part.insert !== "string" || part.attributes)) {
        throw new Error("Seul le texte brut est pris en charge");
    }
    if (values) {
        const title = values.get("title");
        if (typeof title !== "string" || !title.trim() || title.length > titleLimit ||
            (!includeFields && values.size !== 1)) {
            throw new Error("Titre ou champs invalides");
        }
    }
    return snapshot(doc, text.toString(), values !== null);
}

export function replacePageContent(previous, title, description) {
    const doc = new Y.Doc();
    const text = doc.getText("description");
    const values = doc.getMap("values");
    Y.applyUpdate(doc, decode(previous));
    doc.transact(() => {
        if (description !== text.toString()) {
            text.delete(0, text.length);
            if (description) text.insert(0, description);
        }
        if (values.get("title") !== title) values.set("title", title);
    });
    return snapshot(doc, text.toString(), true);
}
