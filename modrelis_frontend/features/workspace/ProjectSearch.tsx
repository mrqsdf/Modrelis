"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getCards, getCardTypes, type CardDto, type CardTypeDto } from "../cards/card.api";
import { itemHref } from "../cards/cardHref";
import { pageHref, useProjectPages } from "../pages/ProjectPages";
import { searchName } from "../searchName";
import Icon from "../ui/Icon";
import Modal from "../ui/Modal";
import TextField from "../ui/TextField";

export default function ProjectSearch({ dismiss }: { dismiss: () => void }) {
    const workspace = useProjectPages();
    const projectUuid = workspace?.projectUuid;
    const [query, setQuery] = useState("");
    const [cards, setCards] = useState<CardDto[] | null>();
    const [types, setTypes] = useState<CardTypeDto[] | null>();

    useEffect(() => {
        if (!projectUuid) return;
        const controller = new AbortController();
        const { signal } = controller;
        void getCards(projectUuid, { signal }).then(result => {
            if (!signal.aborted) setCards(result);
        }).catch(() => { if (!signal.aborted) setCards(null); });
        void getCardTypes(projectUuid, signal).then(result => {
            if (!signal.aborted) setTypes(result);
        }).catch(() => { if (!signal.aborted) setTypes(null); });
        return () => controller.abort();
    }, [projectUuid]);

    if (!workspace) return null;
    const base = `${workspace.projectHref}/c`;
    const groups = [
        { label: "Pages", icon: "file", entries: workspace.index?.pages?.map(page => ({
            ...page, href: pageHref(workspace.projectHref, page),
        })) },
        { label: "Fiches", icon: "cards", entries: cards?.map(card => ({
            ...card, href: itemHref(base, "card", card.title, card.uuid),
        })) },
        { label: "Types de fiches", icon: "layers", entries: types?.map(type => ({
            ...type, href: itemHref(base, "cardtype", type.title, type.uuid),
        })) },
    ] as const;
    const term = searchName(query);
    const matches = groups.map(group => ({
        ...group, entries: group.entries?.filter(item => searchName(item.title).includes(term)) ?? [],
    }));
    const loading = cards === undefined || types === undefined || !workspace.index;
    const incomplete = cards === null || types === null || workspace.index?.unavailable || workspace.index?.error;

    return (
        <Modal title="Rechercher dans ce projet" dismiss={dismiss}>
            <TextField name="search" type="search" label="Nom d’une page, d’une fiche ou d’un type"
                       value={query} autoFocus onChange={event => setQuery(event.target.value)} />
            {loading && <p role="status">Chargement des éléments du projet…</p>}
            {incomplete && <p className="field-error" role="status">Certains éléments du projet sont indisponibles.</p>}
            {!loading && !matches.some(group => group.entries.length) && <p>Aucun résultat dans ce projet.</p>}
            {matches.map(group => group.entries.length > 0 && (
                <section key={group.label}>
                    <h3 className="workspace-section">{group.label}</h3>
                    <ul>{group.entries.map(item => (
                        <li key={item.uuid}>
                            <Link href={item.href} className="workspace-nav" onClick={dismiss}>
                                <Icon name={group.icon} /> {item.title}
                            </Link>
                        </li>
                    ))}</ul>
                </section>
            ))}
            <div className="dialog-footer"><button type="button" className="btn btn--secondary" onClick={dismiss}>Fermer</button></div>
        </Modal>
    );
}
