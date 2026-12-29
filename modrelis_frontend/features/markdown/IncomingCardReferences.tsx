"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { CardDto } from "../cards/card.api";
import { pageHref, useProjectPages } from "../pages/ProjectPages";
import Icon from "../ui/Icon";
import { findReferenceTarget } from "./cardReferences";
import { getCardReferenceTargets } from "./references";
import styles from "./CardReferenceLink.module.css";

export default function IncomingCardReferences({ projectUuid, cardUuid, cards, close }: {
    projectUuid: string;
    cardUuid: string;
    cards: readonly CardDto[];
    close: () => void;
}) {
    const workspace = useProjectPages();
    const index = workspace?.projectUuid === projectUuid ? workspace.index : undefined;
    const pages = index?.pages;
    const matches = useMemo(() => pages?.filter(page =>
        page.projectUuid === projectUuid && Array.from(getCardReferenceTargets(page.description ?? "")).some(target =>
            findReferenceTarget(cards, target)?.uuid === cardUuid
        )
    ).sort((a, b) => a.title.localeCompare(b.title, "fr")), [pages, projectUuid, cards, cardUuid]);

    if (!workspace || workspace.projectUuid !== projectUuid || index?.unavailable) return null;

    return (
        <span className={styles.incoming}>
            <strong className={styles.caption}>Références entrantes</strong>
            {index?.error ? <span className={styles.empty}>Impossible de charger les pages.</span>
                : !matches ? <span className={styles.empty}>Chargement des pages…</span>
                    : matches.length === 0 ? <span className={styles.empty}>Aucune page ne cite cette fiche.</span>
                        : matches.map(page => (
                            <Link key={page.uuid} href={pageHref(workspace.projectHref, page)} className={styles.pageLink} onClick={close}>
                                <Icon name="file" /> {page.title}
                            </Link>
                        ))}
        </span>
    );
}
