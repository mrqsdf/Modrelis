import type {CardDto, CardFieldDto} from "../cards/card.api";

export function normalizeReferenceLabel(value: string) {
    return value.trim().normalize("NFC").toLocaleLowerCase("fr");
}

export function findReferenceTarget<T extends {uuid: string; title: string}>(items: readonly T[], target: string) {
    const key = normalizeReferenceLabel(target);
    const byId = items.find(item => item.uuid.toLowerCase() === key);
    if (byId) return byId;

    const matches = items.filter(item => normalizeReferenceLabel(item.title) === key);
    return matches.length === 1 ? matches[0] : undefined;
}

export function resolveCardField(
    cards: readonly CardDto[],
    card: CardDto,
    definitions: readonly CardFieldDto[],
    field: string,
) {
    const key = normalizeReferenceLabel(field);
    const matchingDefinitions = definitions.filter(definition => normalizeReferenceLabel(definition.field) === key);
    const values = (card.fieldValues ?? []).filter(value => normalizeReferenceLabel(value.key) === key);
    if (matchingDefinitions.length > 1 || values.length > 1) return undefined;

    const [definition] = matchingDefinitions;
    const [value] = values;
    if (definition?.fieldType === "CARD" && value?.value) {
        const uuid = value.value.trim().toLowerCase();
        return cards.find(candidate => candidate.uuid.toLowerCase() === uuid);
    }

    if (!definition && !value) {
        return key === "name" || key === "title" ? card.title : undefined;
    }
    return value?.value || "—";
}
