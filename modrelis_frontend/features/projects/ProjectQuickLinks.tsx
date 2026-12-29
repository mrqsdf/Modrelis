"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getCards } from "../cards/card.api";
import styles from "../markdown/Document.module.css";
import { pageHref, useProjectPages } from "../pages/ProjectPages";
import Icon from "../ui/Icon";

export default function ProjectQuickLinks({ projectUuid, projectHref }: { projectUuid: string; projectHref: string }) {
    const workspace = useProjectPages();
    const [cardCount, setCardCount] = useState<number | null>();

    useEffect(() => {
        const controller = new AbortController();
        void getCards(projectUuid, { signal: controller.signal }).then(cards => {
            if (!controller.signal.aborted) setCardCount(cards.length);
        }).catch(() => {
            if (!controller.signal.aborted) setCardCount(null);
        });
        return () => controller.abort();
    }, [projectUuid]);

    const index = workspace?.index;
    const pages = index?.pages;
    const firstPage = pages?.find(page => !page.parentUuid) ?? pages?.[0];
    const pageSummary = pages
        ? `${pages.length} ${pages.length === 1 ? "document" : "documents"}`
        : index?.error || index?.unavailable ? "Pages indisponibles" : "Chargement…";
    const cardSummary = typeof cardCount === "number"
        ? `${cardCount} ${cardCount === 1 ? "fiche" : "fiches"}`
        : cardCount === null ? "Nombre de fiches indisponible" : "Chargement…";
    const pageTile = (
        <>
            <span className={styles.quickTitle}><Icon name="file" /> Pages</span>
            <span className={styles.meta}>{pageSummary}</span>
        </>
    );

    return (
        <nav className={styles.quickNavigation} aria-label="Navigation rapide">
            <h2 className={styles.eyebrow}>Navigation rapide</h2>
            <div className={styles.quickGrid}>
                {firstPage ? <Link className={styles.quickTile} href={pageHref(projectHref, firstPage)}>{pageTile}</Link>
                    : <div className={styles.quickTile}>{pageTile}</div>}
                <Link className={styles.quickTile} href={`${projectHref}/c`}>
                    <span className={styles.quickTitle}><Icon name="cards" /> Fiches</span>
                    <span className={styles.meta}>{cardSummary}</span>
                </Link>
            </div>
        </nav>
    );
}
