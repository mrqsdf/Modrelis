"use client";

import Link from "next/link";
import {useParams, useRouter} from "next/navigation";
import {useId, useState} from "react";
import ActionForm from "../ActionForm";
import {useApiFeedback} from "../ApiFeedback";
import {CollaborativeDescription, CollaborativeTitle} from "../cards/CollaborativeDescription";
import {ProjectSkeleton} from "../projects/Project";
import {NewPageForm} from "./PageNavigation";
import {deletePage, movePage, type PageDto} from "./pages.api";
import {pageHref, useProjectPages, uuidFromSlug} from "./ProjectPages";

export default function PageScreen() {
    const workspace = useProjectPages();
    const {pageSlug} = useParams<{pageSlug: string}>();
    const pageUuid = uuidFromSlug(pageSlug);
    if (!pageUuid) return <p role="alert">Page introuvable dans ce projet.</p>;
    const page = workspace?.index?.pages?.find(item => item.uuid === pageUuid);
    return page ? <PageContent key={page.uuid} page={page}/> : <SelectedPageStatus/>;
}

function SelectedPageStatus() {
    const workspace = useProjectPages();
    if (!workspace) return <p role="alert">Projet introuvable.</p>;
    if (!workspace.index) return <ProjectSkeleton/>;
    if (workspace.index.error) {
        return (
            <div className="space-y-2">
                <p role="alert" className="text-red-300">{workspace.index.error}</p>
                <button type="button" className="underline" onClick={workspace.reload}>Réessayer</button>
            </div>
        );
    }

    return (
        <div className="space-y-2">
            <p role="alert">{workspace.index.unavailable ? "Accès aux pages indisponible." : "Page introuvable dans ce projet."}</p>
            <Link href={workspace.projectHref} className="underline">Retour au projet</Link>
        </div>
    );
}

function PageContent({page}: {page: PageDto}) {
    const workspace = useProjectPages();
    if (!workspace) return null;
    const parent = workspace.index?.pages?.find(item => item.uuid === page.parentUuid);

    return (
        <section className="space-y-4">
            <Link href={parent ? pageHref(workspace.projectHref, parent) : workspace.projectHref}
                  className="inline-flex items-center gap-2 text-sm text-zinc-300 hover:underline">
                <span aria-hidden="true">←</span> {parent ? "Page parente" : "Projet"}
            </Link>
            <CollaborativeDescription kind="pages" projectUuid={workspace.projectUuid} entityUuid={page.uuid}
                                      label="Description" initialDescription={page.description}
                                      onTitleChanged={title => workspace.rename(page.uuid, title)}>
                {({values, writable, setValue}) => (
                    <>
                        <h1 className="text-2xl">
                            {writable ? (
                                <CollaborativeTitle value={values.get("title") ?? page.title}
                                                    setValue={value => setValue("title", value)}
                                                    label="Titre de la page" hideLabel
                                                    maxLength={255} disabled={false}
                                                    className="w-full rounded-[10px] bg-(--tonal-a10) px-4 py-2.5"/>
                            ) : <span className="inline-block max-w-full wrap-break-word rounded-[10px] bg-(--tonal-a10) px-4 py-2.5">{page.title}</span>}
                        </h1>
                        <PageActions page={page} canMove={writable}/>
                    </>
                )}
            </CollaborativeDescription>
        </section>
    );
}

function PageActions({page, canMove}: {page: PageDto; canMove: boolean}) {
    const workspace = useProjectPages();
    const {confirm, fail} = useApiFeedback();
    const router = useRouter();
    const [deleting, setDeleting] = useState(false);
    const parentSelect = useId();
    if (!workspace?.index?.pages) return null;

    const pages = workspace.index.pages;
    const byId = new Map(pages.map(item => [item.uuid, item]));
    const hasChildren = pages.some(item => item.parentUuid === page.uuid);
    const possibleParents = pages.flatMap(item => {
        const ancestors = new Set<string>();
        const titles = [];
        let current: PageDto | undefined = item;
        while (current && !ancestors.has(current.uuid)) {
            if (current.uuid === page.uuid) return [];
            ancestors.add(current.uuid);
            titles.push(current.title);
            current = current.parentUuid ? byId.get(current.parentUuid) : undefined;
        }
        return [{uuid: item.uuid, label: titles.reverse().join(" / ")}];
    });

    async function remove() {
        if (!workspace || !window.confirm(`Supprimer « ${page.title} » ?`)) return;
        setDeleting(true);
        try {
            await confirm(deletePage(workspace.projectUuid, page.uuid));
            workspace.remove(page.uuid);
            const parent = page.parentUuid ? byId.get(page.parentUuid) : undefined;
            router.replace(parent ? pageHref(workspace.projectHref, parent) : workspace.projectHref);
        } catch (error) {
            fail(error);
            setDeleting(false);
        }
    }

    return (
        <details className="space-y-3">
            <summary className="w-fit cursor-pointer rounded-md bg-(--tonal-a10) px-3 py-1.5 text-sm hover:bg-(--tonal-a20)">
                Actions de la page
            </summary>
            <div className="space-y-3 border-s border-white/15 ps-3">
                <NewPageForm parentUuid={page.uuid}/>
                {canMove && (
                    <ActionForm key={page.parentUuid ?? "root"} label="Déplacer" resetOnSuccess={false}
                                action={async form => {
                                    const parentUuid = String(form.get("parentUuid") ?? "") || null;
                                    if (parentUuid === page.parentUuid) return;
                                    const moved = await confirm(movePage(workspace.projectUuid, page.uuid, parentUuid));
                                    workspace.reparent(moved.uuid, moved.parentUuid);
                                }}>
                        <div className="space-y-1">
                            <label htmlFor={parentSelect} className="block text-sm">Page parente</label>
                            <select id={parentSelect} name="parentUuid" defaultValue={page.parentUuid ?? ""}
                                    className="block w-full max-w-md rounded-md bg-(--tonal-a10) px-3 py-2">
                                <option value="">Racine du projet</option>
                                {possibleParents.map(item => <option key={item.uuid} value={item.uuid}>{item.label}</option>)}
                            </select>
                        </div>
                    </ActionForm>
                )}
                {hasChildren ? <p className="text-sm text-zinc-400">Déplace les sous-pages pour pouvoir supprimer cette page.</p> : (
                    <button type="button" disabled={deleting} onClick={() => void remove()}
                            className="rounded-md bg-(--danger-a0) px-3 py-2 text-sm text-red-200 hover:bg-(--danger-a10) disabled:opacity-50">
                        {deleting ? "Suppression…" : "Supprimer la page"}
                    </button>
                )}
            </div>
        </details>
    );
}
