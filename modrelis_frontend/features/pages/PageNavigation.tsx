"use client";

import { useRouter } from "next/navigation";
import { useWorkspaceParams } from "@/features/workspace/useWorkspaceParams";
import {useId, useState} from "react";
import ActionForm from "../ActionForm";
import {useApiFeedback} from "../ApiFeedback";
import {createPage, type PageDto} from "./pages.api";
import {pageHref, useProjectPages, uuidFromSlug} from "./ProjectPages";
import Icon from "../ui/Icon";
import ContextLink from "../ui/ContextLink";
import Modal from "../ui/Modal";

export function NewPageForm({parentUuid = null}: {parentUuid?: string | null}) {
    const formId = useId();
    const [active, setActive] = useState(false);

    return (
        <div className="space-y-2">
            <button type="button" aria-expanded={active} aria-controls={active ? formId : undefined}
                    className={parentUuid ? "rounded-md px-2 py-1 text-sm text-zinc-300 hover:bg-(--tonal-a20)"
                        : "workspace-nav workspace-page-link"}
                    onClick={() => setActive(value => !value)}>
                {!parentUuid && <Icon name="plus" />}
                {active ? "Annuler" : parentUuid ? "Nouvelle sous-page" : "Nouvelle page"}
            </button>
            {active && (
                <div id={formId} className={parentUuid ? "rounded-[10px] bg-(--tonal-a10) p-2" : "surface"}>
                    <PageCreationForm parentUuid={parentUuid} onCreated={() => setActive(false)} />
                </div>
            )}
        </div>
    );
}

export function PageCreationForm({ parentUuid, onCreated }: {
    parentUuid: string | null;
    onCreated: () => void;
}) {
    const workspace = useProjectPages();
    const {confirm} = useApiFeedback();
    const router = useRouter();
    if (!workspace) return null;

    return (
        <ActionForm label="Créer" submitClassName="btn btn--primary" action={async form => {
            const title = String(form.get("title")).trim();
            if (!title) throw new Error("Saisis un titre.");
            const page = await confirm(createPage(workspace.projectUuid, title, parentUuid));
            workspace.save(page);
            onCreated();
            router.push(pageHref(workspace.projectHref, page));
        }}>
            <label className="block space-y-1">
                <span className="text-sm">Titre</span>
                <input name="title" type="text" required maxLength={255} className="workspace-input" />
            </label>
        </ActionForm>
    );
}

export function PageNavigation() {
    const workspace = useProjectPages();
    const {pageSlug} = useWorkspaceParams<{pageSlug?: string}>();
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
            <h2 id={label} className="workspace-section">Pages</h2>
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
    const [creating, setCreating] = useState(false);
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
                        <span aria-hidden="true" className={open ? "rotate-90" : undefined}><Icon name="chevron" /></span>
                    </button>
                )}
                <ContextLink href={pageHref(props.projectHref, page)}
                      aria-current={page.uuid === props.activePage ? "page" : undefined}
                      className="workspace-nav workspace-page-link"
                      menuLabel={`Menu de la page ${page.title}`}
                      actions={close => <button type="button" className="workspace-nav" onClick={() => {
                          close();
                          setCreating(true);
                      }}><Icon name="plus" /> Nouvelle sous-page</button>}>
                    <Icon name="file" />
                    {page.title}
                </ContextLink>
            </div>
            {creating && (
                <Modal title="Nouvelle sous-page" dismiss={() => setCreating(false)}>
                    <PageCreationForm parentUuid={page.uuid} onCreated={() => setCreating(false)} />
                    <button type="button" className="btn btn--secondary mt-3" onClick={() => setCreating(false)}>Annuler</button>
                </Modal>
            )}
            {hasChildren && open && (
                <div id={group} className="mt-1">
                    <PageBranches {...props} parentUuid={page.uuid}/>
                </div>
            )}
        </li>
    );
}
