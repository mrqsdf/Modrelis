"use client";

import { usePathname } from "next/navigation";

type WorkspaceParams = {
    projectSlug?: string;
    cardSlug?: string;
    pageSlug?: string;
};

function decodeSlug(segment?: string) {
    if (!segment) return undefined;
    try {
        return decodeURIComponent(segment);
    } catch {
        return segment;
    }
}

// The static export shares one HTML template per dynamic route.
export function useWorkspaceParams<T extends WorkspaceParams = WorkspaceParams>() {
    const [, project, section, item] = usePathname().split("/");
    if (!project?.startsWith("project-")) return {} as T;
    return {
        projectSlug: decodeSlug(project),
        cardSlug: section === "c" ? decodeSlug(item) : undefined,
        pageSlug: section === "p" ? decodeSlug(item) : undefined,
    } as T;
}
