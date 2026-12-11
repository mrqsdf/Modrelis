"use client";

import Link from "next/link";
import {useParams, useRouter} from "next/navigation";
import {useId, useState} from "react";
import ActionForm from "../ActionForm";
import {useApiFeedback} from "../ApiFeedback";
import {createPage, type PageDto} from "./pages.api";
import {pageHref, useProjectPages, uuidFromSlug} from "./ProjectPages";

export function ProjectMobileNavigation() {
    const workspace = useProjectPages();
    if (!workspace) return null;

    return (
        <div className="space-y-3 rounded-[10px] border border-white/15 p-3 lg:hidden">
            <Link href={`${workspace.projectHref}/c`}
                  className="block rounded-[10px] bg-(--tonal-a10) px-4 py-2.5 text-sm hover:bg-(--tonal-a20)">
                Liste des fiches
            </Link>
            <PageNavigation/>
        </div>
    );
}

export function NewPageForm({parentUuid = null}: {parentUuid?: string | null}) {
    const workspace = useProjectPages();
    const {confirm} = useApiFeedback();
    const router = useRouter();
    const formId = useId();
    const [active, setActive] = useState(false);
    if (!workspace) return null;

    return (
        <div className="space-y-2">
            <button type="button" aria-expanded={active} aria-controls={active ? formId : undefined}
                    className="rounded-md px-2 py-1 text-sm text-zinc-300 hover:bg-(--tonal-a20)"
                    onClick={() => setActive(value => !value)}>
                {active ? "Annuler" : parentUuid ? "Nouvelle sous-page" : "Nouvelle page"}
            </button>
            {active && (
                <div id={formId} className="rounded-[10px] bg-(--tonal-a10) p-2">
                    <ActionForm label="Créer" action={async form => {
                        const title = String(form.get("title")).trim();
                        if (!title) throw new Error("Saisis un titre.");
                        const page = await confirm(createPage(workspace.projectUuid, title, parentUuid));
                        workspace.save(page);
                        setActive(false);
                        router.push(pageHref(workspace.projectHref, page));
                    }}>
                        <label className="block space-y-1">
                            <span className="text-sm">Titre</span>
                            <input name="title" type="text" required maxLength={255}
                                   className="w-full rounded-md bg-(--tonal-a0) px-3 py-2 text-sm"/>
                        </label>
                    </ActionForm>
                </div>
            )}
        </div>
    );
}

export function PageNavigation() {
    const workspace = useProjectPages();
    const {pageSlug} = useParams<{pageSlug?: string}>();
    const activePage = uuidFromSlug(pageSlug);
    const label = useId();
    if (!workspace || workspace.index?.unavailable) return null;

    const pages = workspace.index?.pages;
    const byId = new Map(pages?.map(page => [page.uuid, page]));
    const byParent = new Map<string | null, PageDto[]>();
    for (const page of pages ?? []) {
        const parent = page.parentUuid && byId.has(page.parentUuid) ? page.parentUuid : null;
        const siblings = byParent.get(parent);
        if (siblings) siblings.push(page);
        else byParent.set(parent, [page]);
    }
    for (const siblings of byParent.values()) {
        siblings.sort((first, second) => first.title.localeCompare(second.title, "fr"));
    }

    const ancestors = new Set<string>();
    let parent = activePage ? byId.get(activePage)?.parentUuid : null;
    while (parent && !ancestors.has(parent)) {
        ancestors.add(parent);
        parent = byId.get(parent)?.parentUuid;
    }

    return (
        <section aria-labelledby={label} className="space-y-2">
            <h2 id={label} className="px-2 pt-1 text-sm font-medium text-zinc-300">Pages</h2>
            {workspace.index?.error ? (
                <div className="space-y-1 px-2 text-sm">
                    <p role="alert" className="text-red-300">{workspace.index.error}</p>
                    <button type="button" className="underline" onClick={workspace.reload}>Réessayer</button>
                </div>
            ) : !pages ? (
                <p role="status" className="px-2 text-sm text-zinc-400">Chargement…</p>
            ) : (
                <>
                    {pages.length === 0 && <p className="px-2 text-sm text-zinc-400">Aucune page.</p>}
                    <PageBranches byParent={byParent} parentUuid={null} projectHref={workspace.projectHref}
                                  activePage={activePage} ancestors={ancestors}/>
                    <NewPageForm/>
                </>
            )}
        </section>
    );
}

type BranchesProps = {
    byParent: Map<string | null, PageDto[]>;
    parentUuid: string | null;
    projectHref: string;
    activePage: string | null;
    ancestors: Set<string>;
};

function PageBranches(props: BranchesProps) {
    const pages = props.byParent.get(props.parentUuid);
    if (!pages?.length) return null;

    return (
        <ul className={props.parentUuid ? "ms-4 space-y-1 border-s border-white/15 ps-2" : "space-y-1"}>
            {pages.map(page => <PageBranch key={page.uuid} page={page} {...props}/>)}
        </ul>
    );
}

function PageBranch({page, ...props}: BranchesProps & {page: PageDto}) {
    const group = useId();
    const hasChildren = props.byParent.has(page.uuid);
    const [choice, setChoice] = useState<{activePage: string | null; open: boolean}>();
    const open = choice && choice.activePage === props.activePage ? choice.open
        : props.ancestors.has(page.uuid) || (choice?.open ?? false);

    return (
        <li className="min-w-0">
            <div className="flex items-start gap-1">
                {hasChildren && (
                    <button type="button" aria-expanded={open} aria-controls={open ? group : undefined}
                            aria-label={`Sous-pages de ${page.title}`}
                            className="grid size-8 shrink-0 place-items-center rounded-md text-zinc-400 hover:bg-(--tonal-a20)"
                            onClick={() => setChoice({activePage: props.activePage, open: !open})}>
                        <span aria-hidden="true" className={open ? "rotate-90" : undefined}>›</span>
                    </button>
                )}
                <Link href={pageHref(props.projectHref, page)}
                      aria-current={page.uuid === props.activePage ? "page" : undefined}
                      className="min-w-0 flex-1 wrap-break-word rounded-md px-2 py-1.5 text-sm hover:bg-(--tonal-a10) aria-[current=page]:bg-(--tonal-a20)">
                    {page.title}
                </Link>
            </div>
            {hasChildren && open && (
                <div id={group} className="mt-1">
                    <PageBranches {...props} parentUuid={page.uuid}/>
                </div>
            )}
        </li>
    );
}
