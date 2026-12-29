export function itemHref(base: string, type: "card" | "cardtype", title: string, uuid: string) {
    const name = title.normalize("NFD").replace(/\p{Diacritic}/gu, "")
        .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return `${base}/${type}-${name || type}--${uuid}`;
}
