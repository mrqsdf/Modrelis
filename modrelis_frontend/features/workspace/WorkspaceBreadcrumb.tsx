"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWorkspaceParams } from "@/features/workspace/useWorkspaceParams";
import { createContext, Fragment, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { pageHref, useProjectPages, uuidFromSlug } from "../pages/ProjectPages";
import { useProjects } from "../projects/ProjectsProvider";
import Icon from "../ui/Icon";
import styles from "./WorkspaceBreadcrumb.module.css";

type Crumb = { label: string; href?: string };
type Detail = { path: string; title: string; parent?: Crumb };
const DetailContext = createContext<Detail | undefined>(undefined);
const SetDetailContext = createContext<Dispatch<SetStateAction<Detail | undefined>> | null>(null);

export function WorkspaceBreadcrumbProvider({ children }: { children: ReactNode }) {
    const [detail, setDetail] = useState<Detail>();
    return (
        <SetDetailContext.Provider value={setDetail}>
            <DetailContext.Provider value={detail}>{children}</DetailContext.Provider>
        </SetDetailContext.Provider>
    );
}

export function useCardBreadcrumb(title?: string, parentLabel?: string, parentHref?: string) {
    const setDetail = useContext(SetDetailContext);
    const path = usePathname().replace(/\/$/, "");
    useEffect(() => {
        if (!setDetail || !title) return;
        const detail: Detail = {
            path, title,
            parent: parentLabel && parentHref ? { label: parentLabel, href: parentHref } : undefined,
        };
        setDetail(detail);
        return () => setDetail(current => current === detail ? undefined : current);
    }, [setDetail, path, title, parentLabel, parentHref]);
}

export default function WorkspaceBreadcrumb() {
    const path = usePathname().replace(/\/$/, "");
    const { pageSlug, cardSlug } = useWorkspaceParams<{ pageSlug?: string; cardSlug?: string }>();
    const { projects } = useProjects();
    const workspace = useProjectPages();
    const detail = useContext(DetailContext);
    const crumbs: Crumb[] = [{ label: "Projets", href: "/" }];

    if (path === "/settings") crumbs.push({ label: "Paramètres" });
    if (workspace) {
        const project = projects?.find(item => item.uuid === workspace.projectUuid);
        const { projectHref } = workspace;
        crumbs.push({ label: project?.name ?? "Projet", href: projectHref });
        if (pageSlug) {
            const byId = new Map(workspace.index?.pages?.map(page => [page.uuid, page]));
            const ancestors: Crumb[] = [];
            const seen = new Set<string>();
            let id = uuidFromSlug(pageSlug);
            while (id && !seen.has(id)) {
                const page = byId.get(id);
                if (!page) break;
                seen.add(id);
                ancestors.push({ label: page.title, href: pageHref(projectHref, page) });
                id = page.parentUuid;
            }
            crumbs.push(...(ancestors.length ? ancestors.reverse() : [{ label: "Page" }]));
        } else if (path === `${projectHref}/c` || cardSlug) {
            crumbs.push({ label: "Fiches", href: `${projectHref}/c` });
            if (cardSlug) {
                if (detail?.path === path && detail.parent) crumbs.push(detail.parent);
                crumbs.push({ label: detail?.path === path ? detail.title : cardSlug.startsWith("cardtype-") ? "Type de fiche" : "Fiche" });
            }
        } else crumbs.push({ label: "Vue d’ensemble" });
    }

    return (
        <header className="workspace-top">
            <Icon name="folder" />
            <nav className={styles.crumbs} aria-label="Fil d’Ariane">
                {crumbs.map(({ label, href }, index) => (
                    <Fragment key={href ?? index}>
                        {index > 0 && <Icon name="chevron" />}
                        {index === crumbs.length - 1
                            ? <span aria-current="page" title={label}>{label}</span>
                            : <Link href={href ?? "/"} title={label}>{label}</Link>}
                    </Fragment>
                ))}
            </nav>
        </header>
    );
}
