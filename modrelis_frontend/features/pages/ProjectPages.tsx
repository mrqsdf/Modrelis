"use client";

import {createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode} from "react";
import { useWorkspaceParams } from "@/features/workspace/useWorkspaceParams";
import {getPages, type PageDto} from "./pages.api";
import {ApiRequestError} from "../response.api";

const uuidPattern = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

type PageIndex = {
    projectUuid: string;
    pages?: PageDto[];
    unavailable?: boolean;
    error?: string;
};

type PagesContext = {
    projectUuid: string;
    projectHref: string;
    index?: PageIndex;
    save: (page: PageDto) => void;
    rename: (uuid: string, title: string) => void;
    updateDescription: (uuid: string, description: string) => void;
    reparent: (uuid: string, parentUuid: string | null) => void;
    remove: (uuid: string) => void;
    reload: () => void;
};

const ProjectPagesContext = createContext<PagesContext | null>(null);

export function ProjectPagesProvider({children}: {children: ReactNode}) {
    const {projectSlug} = useWorkspaceParams<{projectSlug?: string}>();
    const projectUuid = uuidFromSlug(projectSlug) ?? "";
    const [index, setIndex] = useState<PageIndex>();
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!projectUuid) return;
        const controller = new AbortController();
        void getPages(projectUuid, controller.signal).then(pages => {
            if (!controller.signal.aborted) setIndex({projectUuid, pages});
        }).catch((error: unknown) => {
            if (controller.signal.aborted) return;
            if (error instanceof ApiRequestError && error.status === 403) {
                setIndex({projectUuid, unavailable: true});
            } else {
                setIndex({projectUuid, error: "Impossible de charger les pages du projet."});
            }
        });
        return () => controller.abort();
    }, [projectUuid, attempt]);

    const change = useCallback((update: (pages: PageDto[]) => PageDto[]) => {
        setIndex(current => {
            if (current?.projectUuid !== projectUuid || !current.pages) return current;
            const pages = update(current.pages);
            return pages === current.pages ? current : {...current, pages};
        });
    }, [projectUuid]);

    const value = useMemo<PagesContext | null>(() => projectSlug && projectUuid ? {
        projectUuid,
        projectHref: `/${encodeURIComponent(projectSlug)}`,
        index: index?.projectUuid === projectUuid ? index : undefined,
        save: page => change(pages => pages.some(item => item.uuid === page.uuid)
            ? pages.map(item => item.uuid === page.uuid ? page : item)
            : [...pages, page]),
        rename: (uuid, title) => change(pages => pages.map(page => page.uuid === uuid && page.title !== title
            ? {...page, title} : page)),
        updateDescription: (uuid, description) => change(pages => {
            if (!pages.some(page => page.uuid === uuid && page.description !== description)) return pages;
            return pages.map(page => page.uuid === uuid ? {...page, description} : page);
        }),
        reparent: (uuid, parentUuid) => change(pages => pages.map(page => page.uuid === uuid
            ? {...page, parentUuid} : page)),
        remove: uuid => change(pages => pages.filter(page => page.uuid !== uuid)),
        reload: () => {
            setIndex(undefined);
            setAttempt(value => value + 1);
        },
    } : null, [projectSlug, projectUuid, index, change]);

    return <ProjectPagesContext.Provider value={value}>{children}</ProjectPagesContext.Provider>;
}

export function useProjectPages() {
    return useContext(ProjectPagesContext);
}

export function uuidFromSlug(slug?: string) {
    const uuid = slug?.split("--").at(-1) ?? "";
    return uuidPattern.test(uuid) ? uuid.toLowerCase() : null;
}

export function pageHref(projectHref: string, page: Pick<PageDto, "uuid" | "title">) {
    const slug = page.title.normalize("NFD").replace(/\p{Diacritic}/gu, "")
        .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return `${projectHref}/p/page-${slug || "page"}--${page.uuid}`;
}
