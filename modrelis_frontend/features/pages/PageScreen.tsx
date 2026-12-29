"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspaceParams } from "@/features/workspace/useWorkspaceParams";
import {useEffect, useId, useState} from "react";
import ActionForm from "../ActionForm";
import {useApiFeedback} from "../ApiFeedback";
import {CollaborativeDescription, CollaborativeTitle} from "../cards/CollaborativeDescription";
import styles from "../markdown/Document.module.css";
import DocumentHeader from "../markdown/DocumentHeader";
import {ProjectSkeleton} from "../projects/Project";
import {getProject} from "../projects/project.api";
import {PageCreationForm} from "./PageNavigation";
import ContextMenu, { useContextMenu } from "../ui/ContextMenu";
import { CopyLinkAction } from "../ui/ContextLink";
import Icon from "../ui/Icon";
import Modal from "../ui/Modal";
import {deletePage, movePage, type PageDto} from "./pages.api";
import {pageHref, useProjectPages, uuidFromSlug} from "./ProjectPages";
export default function PageScreen() {
    const workspace = useProjectPages();
    const {pageSlug} = useWorkspaceParams<{pageSlug: string}>();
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
    const titleId = useId();
    const [memberCount, setMemberCount] = useState<number>();
    const menu = useContextMenu();

    useEffect(() => {
        const controller = new AbortController();
        void getProject(page.projectUuid, controller.signal).then(project => {
            if (!controller.signal.aborted) setMemberCount(project.memberCount);
        }).catch(() => {
            // Project metadata may be unavailable to a user who can read pages.
        });
        return () => controller.abort();
    }, [page.projectUuid]);

    if (!workspace) return null;
    const parent = workspace.index?.pages?.find(item => item.uuid === page.parentUuid);

    return (
        <section className="relative space-y-4" onContextMenu={event => {
            if (event.defaultPrevented || (event.target instanceof Element && event.target.closest("dialog"))) return;
            event.preventDefault();
            const {left, top} = event.currentTarget.getBoundingClientRect();
            menu.open(event.clientX || left, event.clientY || top);
        }}>
            <Link href={parent ? pageHref(workspace.projectHref, parent) : workspace.projectHref}
                  className={`${styles.meta} inline-flex items-center gap-2 pe-10 hover:underline`}>
                <span aria-hidden="true">←</span> {parent ? "Page parente" : "Projet"}
            </Link>
            <CollaborativeDescription kind="pages" projectUuid={workspace.projectUuid} entityUuid={page.uuid}
                                      label="Description" initialDescription={page.description}
                                      onDescriptionSaved={description => workspace.updateDescription(page.uuid, description)}
                                      onTitleChanged={title => workspace.rename(page.uuid, title)}>
                {({values, writable, setValue}) => (
                    <>
                        <DocumentHeader kind="page" updatedAt={page.updatedAt} memberCount={memberCount}>
                            {writable ? (
                                <CollaborativeTitle id={titleId} value={values.get("title") ?? page.title}
                                                    setValue={value => setValue("title", value)}
                                                    label="Titre de la page" hideLabel
                                                    maxLength={255} disabled={false}
                                                    className={styles.titleInput}/>
                            ) : page.title}
                        </DocumentHeader>
                        <PageActions page={page} canMove={writable} menu={menu} titleId={titleId}/>
                    </>
                )}
            </CollaborativeDescription>
        </section>
    );
}

function PageActions({page, canMove, menu, titleId}: {
    page: PageDto;
    canMove: boolean;
    menu: ReturnType<typeof useContextMenu>;
    titleId: string;
}) {
    const workspace = useProjectPages();
    const {confirm, fail} = useApiFeedback();
    const router = useRouter();
    const [deleting, setDeleting] = useState(false);
    const [dialog, setDialog] = useState<"create" | "move">();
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
        <div className="absolute end-0 top-0">
            <ContextMenu menu={menu} label="Menu de la page">
                <CopyLinkAction href={pageHref(workspace.projectHref, page)} onSelect={menu.close} />
                {canMove && <button type="button" className="workspace-nav" onClick={() => {
                    menu.close();
                    const input = document.getElementById(titleId);
                    if (input instanceof HTMLInputElement) {
                        input.focus();
                        input.select();
                    }
                }}><Icon name="edit" /> Renommer la page</button>}
                <button type="button" className="workspace-nav" onClick={() => {
                    menu.close();
                    setDialog("create");
                }}><Icon name="plus" /> Nouvelle sous-page</button>
                {canMove && <button type="button" className="workspace-nav" onClick={() => {
                    menu.close();
                    setDialog("move");
                }}><Icon name="folder" /> Déplacer la page</button>}
                <button type="button" disabled={hasChildren || deleting}
                        title={hasChildren ? "Déplacez les sous-pages avant de supprimer cette page." : undefined}
                        className="workspace-nav text-(--danger)" onClick={() => {
                    menu.close();
                    void remove();
                }}><Icon name="trash" /> {deleting ? "Suppression…" : "Supprimer la page"}</button>
            </ContextMenu>
            {dialog === "create" && (
                <Modal title="Nouvelle sous-page" dismiss={() => setDialog(undefined)}>
                    <PageCreationForm parentUuid={page.uuid} onCreated={() => setDialog(undefined)} />
                    <button type="button" className="btn btn--secondary mt-3" onClick={() => setDialog(undefined)}>Annuler</button>
                </Modal>
            )}
            {dialog === "move" && (
                <Modal title="Déplacer la page" dismiss={() => setDialog(undefined)}>
                    <ActionForm label="Déplacer" submitClassName="btn btn--primary" resetOnSuccess={false}
                                action={async form => {
                                    const parentUuid = String(form.get("parentUuid") ?? "") || null;
                                    if (parentUuid !== page.parentUuid) {
                                        const moved = await confirm(movePage(workspace.projectUuid, page.uuid, parentUuid));
                                        workspace.reparent(moved.uuid, moved.parentUuid);
                                    }
                                    setDialog(undefined);
                                }}>
                        <div className="space-y-1">
                            <label htmlFor={parentSelect} className="block text-sm">Page parente</label>
                            <select id={parentSelect} name="parentUuid" defaultValue={page.parentUuid ?? ""}
                                    className="workspace-input block max-w-md">
                                <option value="">Racine du projet</option>
                                {possibleParents.map(item => <option key={item.uuid} value={item.uuid}>{item.label}</option>)}
                            </select>
                        </div>
                    </ActionForm>
                    <button type="button" className="btn btn--secondary mt-3" onClick={() => setDialog(undefined)}>Annuler</button>
                </Modal>
            )}
        </div>
    );
}
