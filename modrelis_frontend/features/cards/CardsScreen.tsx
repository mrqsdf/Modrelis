"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useWorkspaceParams } from "@/features/workspace/useWorkspaceParams";
import {createContext, useContext, useEffect, useId, useState, type ReactNode} from "react";
import CardData from "./CardData";
import ActionForm from "../ActionForm";
import {useApiFeedback} from "../ApiFeedback";
import {
    createCard, createCardField, createCardType, deleteCard, deleteCardField, getCard,
    getCardFields, getCards, getCardType, getCardTypes, updateCardField, moveCard, deleteCardType,
    type CardDto, type CardTypeDto, type CardFieldDto, type CardFieldInput, type FieldType,
} from "./card.api";
import {CollaborativeDescription, CollaborativeTitle} from "@/features/cards/CollaborativeDescription";
import Icon from "../ui/Icon";
import ContextLink, { CopyLinkAction } from "../ui/ContextLink";
import ContextMenu, { useContextMenu } from "../ui/ContextMenu";
import TextField from "../ui/TextField";
import Modal from "../ui/Modal";
import { searchName } from "../searchName";
import { useCardBreadcrumb } from "../workspace/WorkspaceBreadcrumb";
import { itemHref } from "./cardHref";
import styles from "./Cards.module.css";

const input = "workspace-input min-w-0";
const fieldTypes: Record<FieldType, string> = {STRING: "Texte", NUMBER: "Nombre", CARD: "Carte"};

function uuidFromSlug(slug: string) {
    const uuid = slug.slice(slug.lastIndexOf("--") < 0 ? 0 : slug.lastIndexOf("--") + 2);
    return /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(uuid) ? uuid : null;
}

export function CardsSkeleton() {
    return (
        <div role="status" className="space-y-3 p-5 motion-safe:animate-pulse">
            <span className="sr-only">Chargement…</span>
            <div aria-hidden className={`${styles.fieldRow} h-9 w-36`}/>
            <div aria-hidden className={`${styles.fieldRow} h-32`}/>
        </div>
    );
}

function ErrorMessage({message}: { message: string }) {
    return <p role="alert" className="field-error">{message}</p>;
}

function errorText(error: unknown) {
    return error instanceof Error ? error.message : "Une erreur est survenue.";
}

function useLoader<T>(load: (signal: AbortSignal) => Promise<T>) {
    const [state, setState] = useState<{ data?: T; error?: string }>({});
    useEffect(() => {
        const controller = new AbortController();
        void load(controller.signal).then(data => {
            if (!controller.signal.aborted) setState({data});
        }).catch((error: unknown) => {
            if (!controller.signal.aborted) setState({error: errorText(error)});
        });
        return () => controller.abort();
    }, [load]);
    return state;
}

function Screen({back, backLabel, title, kind = "cards", action, titleId, menuActions, onDelete, deleting, children}: {
    back: string; backLabel: string; title: string; kind?: "cards" | "layers"; action?: ReactNode; children: ReactNode;
    onDelete?: () => void; deleting?: boolean;
    titleId?: string; menuActions?: (close: () => void) => ReactNode;
}) {
    const menu = useContextMenu();
    const pathname = usePathname();
    const { fail } = useApiFeedback();
    useCardBreadcrumb(titleId ? title : undefined, kind === "cards" ? backLabel : undefined, back);
    return (
        <section className={`${styles.screen} space-y-6`} onContextMenu={event => {
            if (!(event.target instanceof Element && event.target.closest("dialog"))) menu.onContextMenu(event);
        }}>
            <Link href={back} className={styles.back}><span aria-hidden="true">←</span> {backLabel}</Link>
            <header className={styles.heading}>
                <div className="min-w-0 space-y-2">
                    <Icon name={kind} />
                    <h1>{title}</h1>
                </div>
                <div className="flex items-start gap-2">
                    {action}
                    <ContextMenu menu={menu} label={`Menu de ${title}`}>
                        <CopyLinkAction href={pathname} onSelect={menu.close} />
                        {titleId && <button type="button" className="workspace-nav" onClick={() => {
                            menu.close();
                            const input = document.getElementById(titleId);
                            if (input instanceof HTMLInputElement && !input.disabled) {
                                input.focus();
                                input.select();
                            } else fail(new Error("Le titre est en lecture seule."));
                        }}><Icon name="edit" /> Renommer</button>}
                        {menuActions?.(menu.close)}
                        <Link href={back} className="workspace-nav" onClick={menu.close}>
                            <span aria-hidden="true">←</span> {backLabel}
                        </Link>
                        {onDelete && <button type="button" className="workspace-nav text-(--danger)" disabled={deleting}
                                             onClick={() => { menu.close(); onDelete(); }}>
                            <Icon name="trash" /> Supprimer la carte
                        </button>}
                    </ContextMenu>
                </div>
            </header>
            {children}
        </section>
    );
}

function TitleForm({label, maxLength, save}: {
    label: string;
    maxLength: number;
    save: (title: string) => Promise<void>;
}) {
    return (
        <details className="space-y-3">
            <summary
                className="btn btn--primary w-fit cursor-pointer list-none">{label}</summary>
            <ActionForm label={label} submitClassName="btn btn--primary" action={async form => {
                const title = String(form.get("title")).trim();
                if (!title) throw new Error("Saisis un titre.");
                await save(title);
            }}>
                <input className={input} name="title" aria-label="Titre" placeholder="Titre" required
                       maxLength={maxLength}/>
            </ActionForm>
        </details>
    );
}

function FieldForm({save, field, cancel}: {
    save: (input: CardFieldInput) => Promise<void>;
    field?: CardFieldDto;
    cancel?: () => void;
}) {
    const form = (
        <ActionForm label={field ? "Enregistrer" : "Ajouter le champ"} submitClassName="btn btn--primary"
                    action={async form => {
                        const name = String(form.get("field")).trim();
                        if (!name) throw new Error("Saisis un nom de champ.");
                        await save({
                            field: name,
                            fieldType: form.get("fieldType") as FieldType,
                            obligatory: form.has("obligatory"),
                        });
                    }}>
            <input className={input} aria-label="Nom du champ" placeholder="Nom du champ"
                   name="field" defaultValue={field?.field} required maxLength={150}/>
            <select className={input} aria-label="Type du champ" name="fieldType"
                    defaultValue={field?.fieldType ?? "STRING"}>
                {Object.entries(fieldTypes).map(([value, name]) => <option key={value}
                                                                           value={value}>{name}</option>)}
            </select>
            <label className="flex items-center gap-2">
                <input type="checkbox" name="obligatory" defaultChecked={field?.obligatory}/> Obligatoire
            </label>
            {cancel && <button type="button" className="text-sm underline" onClick={cancel}>Annuler</button>}
        </ActionForm>
    );
    if (field) return form;
    return (
        <details className="space-y-3">
            <summary className="btn btn--secondary cursor-pointer list-none">
                Ajouter un champ
            </summary>
            {form}
        </details>
    );
}

function FieldRow({field, save, remove}: {
    field: CardFieldDto;
    save: (input: CardFieldInput) => Promise<void>;
    remove: () => Promise<void>;
}) {
    const [editing, setEditing] = useState(false);
    const [pending, setPending] = useState(false);
    const {fail} = useApiFeedback();

    async function handleDelete() {
        if (!window.confirm("Supprimer ce champ ?")) return;
        setPending(true);
        try {
            await remove();
        } catch (error) {
            fail(error);
            setPending(false);
        }
    }

    return (
        <div className={`${styles.fieldRow} space-y-2`}>
            <div className="flex flex-wrap items-center gap-3">
                <span className="max-w-[40%] wrap-break-word">{field.field} :</span>
                <span className={`min-w-24 flex-1 ${styles.muted}`}>
                    {fieldTypes[field.fieldType]}{field.obligatory ? " · Obligatoire" : ""}
                </span>
                {!editing && <button type="button" disabled={pending}
                                     className="btn btn--secondary"
                                     aria-label={`Modifier le champ ${field.field}`}
                                     onClick={() => setEditing(true)}>Modifier</button>}
                <button className="btn btn--ghost text-(--danger)" type="button" disabled={pending || editing}
                        aria-label={`Supprimer le champ ${field.field}`} onClick={handleDelete}>
                    {pending ? "Suppression…" : "Supprimer"}
                </button>
            </div>
            {editing && (
                <FieldForm field={field} cancel={() => setEditing(false)} save={async input => {
                    await save(input);
                    setEditing(false);
                }}/>
            )}
        </div>
    );
}

type ProjectScope = { projectUuid: string; base: string };
type ItemScope = ProjectScope & { uuid: string };

const TypesContext = createContext<{
    types?: CardTypeDto[];
    error?: string;
    add: (title: string) => Promise<void>;
    update: (type: CardTypeDto) => void;
    forget: (uuid: string) => void;
    refreshLists: () => void;
    listVersion: number;
}>({
    add: async () => {
        throw new Error("Liste des types indisponible.");
    },
    update: () => {
    },
    forget: () => {},
    refreshLists: () => {},
    listVersion: 0,
});

export function CardsWorkspace({children}: { children: ReactNode }) {
    const {projectSlug} = useWorkspaceParams<{ projectSlug: string }>();
    const projectUuid = uuidFromSlug(projectSlug);
    if (!projectUuid) return <ErrorMessage message="UUID de projet invalide."/>;
    const base = `/${encodeURIComponent(projectSlug)}/c`;
    return <CardsWorkspaceContent key={projectUuid} projectUuid={projectUuid}
                                  base={base}>{children}</CardsWorkspaceContent>;
}

function CardsWorkspaceContent({projectUuid, base, children}: ProjectScope & { children: ReactNode }) {
    const {cardSlug} = useWorkspaceParams<{ cardSlug?: string }>();
    const [load] = useState(() => (signal: AbortSignal) => getCardTypes(projectUuid, signal));
    const {data, error} = useLoader(load);
    const [changes, setChanges] = useState<Record<string, CardTypeDto | null>>({});
    const [listVersion, setListVersion] = useState(0);
    const {confirm} = useApiFeedback();
    const types = data && Object.values({
        ...Object.fromEntries(data.map(type => [type.uuid, type])),
        ...changes,
    }).filter((type): type is CardTypeDto => type !== null);
    return (
        <TypesContext.Provider value={{
            types, error,
            add: async title => {
                const type = await confirm(createCardType(projectUuid, title));
                setChanges(items => ({...items, [type.uuid]: type}));
            },
            update: type => setChanges(items => items[type.uuid] === null ? items : {...items, [type.uuid]: type}),
            forget: uuid => setChanges(items => ({...items, [uuid]: null})),
            refreshLists: () => setListVersion(value => value + 1),
            listVersion,
        }}>
            <div className={styles.workspace}>
                <nav aria-label="Types de cartes" className={styles.typeNavigation}>
                    <p className={styles.typeNavigationTitle}>Types de cartes</p>
                    <Link href={base} className="workspace-nav" aria-current={!cardSlug ? "page" : undefined}>
                        <Icon name="layers" /> Tous les types
                    </Link>
                    {error && <ErrorMessage message={error}/>}
                    {!types && !error && <CardsSkeleton/>}
                    {types?.map(type => (
                        <ContextLink key={type.uuid} href={itemHref(base, "cardtype", type.title, type.uuid)}
                              menuLabel={`Menu du type ${type.title}`}
                              className="workspace-nav"
                              aria-current={cardSlug?.startsWith("cardtype-") && uuidFromSlug(cardSlug) === type.uuid ? "page" : undefined}>
                            {type.title}
                        </ContextLink>
                    ))}
                </nav>
                <div className="min-w-0">{children}</div>
            </div>
        </TypesContext.Provider>
    );
}

function CardsGrid({base, cards, types}: { base: string; cards: CardDto[]; types: CardTypeDto[] }) {
    const names = new Map(types.map(type => [type.uuid, type.title]));
    return (
        <ul className="grid gap-5 lg:grid-cols-2 lg:gap-6">
            {cards.map(card => (
                <li key={card.uuid} className="min-w-0">
                    <CardData title={card.title} description={card.description ?? ""} uuid={card.uuid} badge={names.get(card.cardTypeUUID)}
                              href={itemHref(base, "card", card.title, card.uuid)}/>
                </li>
            ))}
        </ul>
    );
}

function NameFilter({query, onChange}: {query: string; onChange: (value: string) => void}) {
    return (
        <div className={styles.filter}>
            <TextField type="search" label="Filtrer par nom" value={query} onChange={event => onChange(event.target.value)} />
        </div>
    );
}

function ResultCount({count, singular, plural}: {count: number; singular: string; plural: string}) {
    return <p className={styles.muted} role="status">{count} {count === 1 ? singular : plural}</p>;
}

function TypesScreen({projectUuid, base}: ProjectScope) {
    const {types, error, add} = useContext(TypesContext);
    const [loadCards] = useState(() => (signal: AbortSignal) => getCards(projectUuid, {signal}));
    const {data: cards, error: cardsError} = useLoader(loadCards);
    const [query, setQuery] = useState("");
    const term = searchName(query);
    const filteredTypes = types?.filter(type => searchName(type.title).includes(term));
    const filteredCards = cards?.filter(card => searchName(card.title).includes(term));

    return (
        <Screen back={base.slice(0, -2)} backLabel="Projet" title="Fiches du projet"
                action={types && <TitleForm label="Ajouter un type de carte" maxLength={150} save={add}/>}>
            {error && <ErrorMessage message={error}/>}
            {!types && !error && <CardsSkeleton/>}
            <NameFilter query={query} onChange={setQuery} />
            {filteredTypes && (
                <section className="space-y-4" aria-labelledby="project-card-types">
                    <h2 id="project-card-types" className={styles.sectionTitle}>Types de cartes</h2>
                    <ResultCount count={filteredTypes.length} singular="type de fiche" plural="types de fiches" />
                    {!filteredTypes.length && <p>{term ? "Aucun type ne correspond à la recherche." : "Aucun type de carte."}</p>}
                    <ul className="grid gap-5 lg:grid-cols-2">
                        {filteredTypes.map(type => (
                            <li key={type.uuid}>
                                <CardData kind="type" title={type.title} description={type.description ?? ""} uuid={type.uuid}
                                          href={itemHref(base, "cardtype", type.title, type.uuid)}/>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            <section className="space-y-4" aria-labelledby="project-all-cards">
                <h2 id="project-all-cards" className={styles.sectionTitle}>Toutes les cartes</h2>
                {cardsError && <ErrorMessage message={cardsError}/>}
                {!cards && !cardsError && <CardsSkeleton/>}
                {filteredCards && <>
                    <ResultCount count={filteredCards.length} singular="fiche" plural="fiches" />
                    {!filteredCards.length && <p>{term ? "Aucune fiche ne correspond à la recherche." : "Aucune carte dans ce projet."}</p>}
                    <CardsGrid base={base} cards={filteredCards} types={types ?? []} />
                </>}
            </section>
        </Screen>
    );
}

function TypeScreen({projectUuid, base, uuid}: ItemScope) {
    const [load] = useState(() => async (signal: AbortSignal) => {
        const [type, fields, cards] = await Promise.all([
            getCardType(projectUuid, uuid, signal),
            getCardFields(projectUuid, uuid, signal),
            getCards(projectUuid, {cardTypeUuid: uuid, signal}),
        ]);
        return {type, fields, cards};
    });
    const {data, error} = useLoader(load);
    if (error) return <ErrorMessage message={error}/>;
    if (!data) return <CardsSkeleton/>;
    return <TypeDetails key={data.cards.map(card => card.uuid).join(",")}
                        projectUuid={projectUuid} base={base} uuid={uuid} {...data} />;
}

function TypeDetails({projectUuid, base, uuid, type, fields, cards}: ItemScope & {
    type: Awaited<ReturnType<typeof getCardType>>;
    fields: CardFieldDto[];
    cards: Awaited<ReturnType<typeof getCards>>;
}) {
    const [currentFields, setFields] = useState(fields);
    const [currentCards, setCards] = useState(cards);
    const [currentTitle, setTitle] = useState(type.title);
    const [query, setQuery] = useState("");
    const [deleteOpen, setDeleteOpen] = useState(false);
    const {update, forget, refreshLists} = useContext(TypesContext);
    const {confirm, succeed} = useApiFeedback();
    const router = useRouter();
    const titleId = useId();
    const term = searchName(query);
    const results = currentCards.filter(card => searchName(card.title).includes(term));
    return (
        <Screen back={base} backLabel="Types de cartes" title={currentTitle} kind="layers" titleId={titleId}
                menuActions={close => <button type="button" className="workspace-nav text-(--danger)"
                                             onClick={() => { close(); setDeleteOpen(true); }}>
                    <Icon name="trash" /> Supprimer le type de fiche
                </button>}
                action={<TitleForm label="Ajouter une carte" maxLength={255} save={async title => {
                    const card = await confirm(createCard(projectUuid, uuid, title));
                    setCards(items => [...items, card]);
                }}/>}>
            <CollaborativeDescription kind="card-types" projectUuid={projectUuid} entityUuid={uuid}
                                      label="Description du type de carte" initialDescription={type.description}
                                      onTitleChanged={title => {
                                          setTitle(title);
                                          update({...type, title});
                                      }}
                                      onFieldsChanged={async signal => {
                                          const updated = await getCardFields(projectUuid, uuid, signal);
                                          if (!signal.aborted) setFields(updated);
                                      }}>
                {({values, writable, setValue}) => (
                    <CollaborativeTitle id={titleId} className={input} label="Titre du type de carte"
                                        maxLength={150} disabled={!writable}
                                        value={values.get("title") ?? currentTitle}
                                        setValue={value => setValue("title", value)}/>
                )}
            </CollaborativeDescription>
            <section aria-label="Configuration des champs" className="space-y-4">
                <h2 className={styles.sectionTitle}>Champs</h2>
                <div className="grid gap-4 xl:grid-cols-2">
                    {currentFields.map(field => (
                        <FieldRow key={field.uuid} field={field} save={async input => {
                            const updated = await confirm(updateCardField(projectUuid, uuid, field.uuid, input));
                            setFields(items => items.map(item => item.uuid === updated.uuid ? updated : item));
                        }} remove={async () => {
                            await confirm(deleteCardField(projectUuid, uuid, field.uuid));
                            setFields(items => items.filter(item => item.uuid !== field.uuid));
                        }}/>
                    ))}
                </div>
                <FieldForm save={async input => {
                    const created = await confirm(createCardField(projectUuid, uuid, input));
                    setFields(items => items.some(item => item.uuid === created.uuid) ? items : [...items, created]);
                }}/>
            </section>
            <section className={`${styles.divider} space-y-5 pt-5`}>
                <h2 className={styles.sectionTitle}>Cartes</h2>
                <NameFilter query={query} onChange={setQuery}/>
                <ResultCount count={results.length} singular="fiche" plural="fiches" />
                {!results.length && <p>{term ? "Aucune fiche ne correspond à la recherche." : "Aucune carte pour ce type."}</p>}
                <CardsGrid base={base} cards={results} types={[{...type, title: currentTitle}]}/>
            </section>
            {deleteOpen && (
                <Modal title="Supprimer le type de fiche" dismiss={() => setDeleteOpen(false)}>
                    <ActionForm label="Confirmer la suppression" submitClassName="btn btn--danger" inlineFeedback
                                action={async () => {
                                    await deleteCardType(projectUuid, uuid);
                                    forget(uuid);
                                    refreshLists();
                                    setDeleteOpen(false);
                                    succeed("Type de fiche supprimé.");
                                    router.replace(base);
                                }}>
                        <p>Supprimer « {currentTitle} », ses champs et toutes les fiches de ce type ?</p>
                    </ActionForm>
                    <button type="button" className="btn btn--secondary mt-3" onClick={() => setDeleteOpen(false)}>Annuler</button>
                </Modal>
            )}
        </Screen>
    );
}

function CardScreen({projectUuid, base, uuid}: ItemScope) {
    const [load] = useState(() => async (signal: AbortSignal) => {
        const card = await getCard(projectUuid, uuid, signal);
        const [type, fields, related] = await Promise.all([
            getCardType(projectUuid, card.cardTypeUUID, signal),
            getCardFields(projectUuid, card.cardTypeUUID, signal),
            getCards(projectUuid, {cardTypeUuid: card.cardTypeUUID, signal}),
        ]);
        const choices = fields.some(field => field.fieldType === "CARD")
            ? await getCards(projectUuid, {signal})
            : [];
        return {card, type, fields, choices, related: related.filter(item => item.uuid !== uuid)};
    });
    const {data, error} = useLoader(load);
    const router = useRouter();
    const [deleting, setDeleting] = useState(false);
    const [moveOpen, setMoveOpen] = useState(false);
    const [liveTitle, setTitle] = useState<string>();
    const [liveFields, setFields] = useState<{fields: CardFieldDto[]; choices: CardDto[]}>();
    const {confirm, fail} = useApiFeedback();
    const { types, refreshLists } = useContext(TypesContext);
    const titleId = useId();
    if (error) return <ErrorMessage message={error}/>;
    if (!data) return <CardsSkeleton/>;
    const {type, card, related} = data;
    const {fields, choices} = liveFields ?? data;
    const title = liveTitle ?? card.title;
    const back = itemHref(base, "cardtype", type.title, type.uuid);
    const destinations = types?.filter(item => item.uuid !== type.uuid) ?? [];

    async function remove() {
        if (!window.confirm(`Supprimer la carte « ${title} » ?`)) return;
        setDeleting(true);
        try {
            await confirm(deleteCard(projectUuid, uuid));
            refreshLists();
            router.replace(back);
        } catch (error) {
            fail(error);
            setDeleting(false);
        }
    }

    return (
        <Screen back={back} backLabel={type.title} title={title} titleId={titleId}
                onDelete={() => void remove()} deleting={deleting}
                menuActions={close => destinations.length > 0 && (
                    <button type="button" className="workspace-nav" onClick={() => { close(); setMoveOpen(true); }}>
                        <Icon name="layers" /> Changer de type
                    </button>
                )}
                action={<button type="button" disabled={deleting} onClick={remove}
                                className="btn btn--secondary text-(--danger)">
                    {deleting ? "Suppression…" : "Supprimer la carte"}
                </button>}>
            <CollaborativeDescription kind="cards" projectUuid={projectUuid} entityUuid={uuid}
                                      label="Description" initialDescription={card.description} onTitleChanged={setTitle}
                                      onFieldsChanged={async signal => {
                                          const updated = await getCardFields(projectUuid, type.uuid, signal);
                                          const options = updated.some(field => field.fieldType === "CARD")
                                              ? await getCards(projectUuid, {signal}) : [];
                                          if (!signal.aborted) setFields({fields: updated, choices: options});
                                      }}>
                {({values, writable, setValue}) => (
                    <>
                        <CollaborativeTitle id={titleId} className={input} label="Titre de la carte"
                                            maxLength={255} disabled={!writable}
                                            value={values.get("title") ?? title}
                                            setValue={value => setValue("title", value)}/>
                        <div className="grid gap-4 lg:grid-cols-2">
                            {fields.map(field => {
                                const key = `field:${field.field}`;
                                const value = values.get(key) ?? "";
                                return (
                                    <label key={field.uuid} className="flex items-center gap-3">
                                        <span className="max-w-[40%] shrink-0 wrap-break-word">
                                            {field.field}{field.obligatory ? " *" : ""} :
                                        </span>
                                        {field.fieldType === "CARD" ? (
                                            <select className={input} value={value} disabled={!writable}
                                                    onChange={event => setValue(key, event.target.value)}
                                                    required={field.obligatory}>
                                                <option value="">Choisir une carte</option>
                                                {value && !choices.some(choice => choice.uuid === value) && (
                                                    <option value={value}>Carte indisponible</option>
                                                )}
                                                {choices.map(choice => (
                                                    <option key={choice.uuid} value={choice.uuid}>{choice.title}</option>
                                                ))}
                                            </select>
                                        ) : (
                                            <input className={input} value={value} disabled={!writable}
                                                   onChange={event => setValue(key, event.target.value)}
                                                   required={field.obligatory}
                                                   type={field.fieldType === "NUMBER" ? "number" : "text"}
                                                   step={field.fieldType === "NUMBER" ? "any" : undefined}/>
                                        )}
                                    </label>
                                );
                            })}
                        </div>
                    </>
                )}
            </CollaborativeDescription>
            {related.length > 0 && (
                <section className={`${styles.divider} hidden space-y-4 pt-5 lg:block`}>
                    <h2 className={styles.sectionTitle}>Autres cartes de ce type</h2>
                    <CardsGrid base={base} cards={related} types={[type]}/>
                </section>
            )}
            {moveOpen && (
                <Modal title="Changer le type de fiche" dismiss={() => setMoveOpen(false)}>
                    <ActionForm label="Déplacer la fiche" submitClassName="btn btn--primary" inlineFeedback action={async form => {
                        const destination = destinations.find(item => item.uuid === form.get("type"));
                        if (!destination) throw new Error("Choisissez un type de ce projet.");
                        await confirm(moveCard(projectUuid, uuid, destination.uuid));
                        setMoveOpen(false);
                        refreshLists();
                        router.replace(itemHref(base, "cardtype", destination.title, destination.uuid));
                    }}>
                        <label className="block space-y-1">
                            <span>Nouveau type</span>
                            <select className={input} name="type" required defaultValue="">
                                <option value="">Choisir un type</option>
                                {destinations.map(item => <option key={item.uuid} value={item.uuid}>{item.title}</option>)}
                            </select>
                        </label>
                        <p className={styles.muted}>La fiche affichera les champs du nouveau type.</p>
                    </ActionForm>
                    <button type="button" className="btn btn--secondary mt-3" onClick={() => setMoveOpen(false)}>Annuler</button>
                </Modal>
            )}
        </Screen>
    );
}

export function CardsScreen() {
    const {projectSlug, cardSlug} = useWorkspaceParams<{ projectSlug: string; cardSlug?: string }>();
    const { listVersion } = useContext(TypesContext);
    const projectUuid = uuidFromSlug(projectSlug);
    if (!projectUuid) return <ErrorMessage message="UUID de projet invalide."/>;
    const base = `/${encodeURIComponent(projectSlug)}/c`;
    if (!cardSlug) return <TypesScreen key={`${base}:${listVersion}`} projectUuid={projectUuid} base={base}/>;
    const uuid = uuidFromSlug(cardSlug);
    if (!uuid) return <ErrorMessage message="UUID de carte ou de type invalide."/>;
    return cardSlug.startsWith("cardtype-")
        ? <TypeScreen key={`${base}/${cardSlug}:${listVersion}`} projectUuid={projectUuid} base={base} uuid={uuid}/>
        : <CardScreen key={`${base}/${cardSlug}:${listVersion}`} projectUuid={projectUuid} base={base} uuid={uuid}/>;
}
