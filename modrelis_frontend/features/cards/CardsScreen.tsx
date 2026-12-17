"use client";

import Link from "next/link";
import {useParams, useRouter} from "next/navigation";
import {createContext, useContext, useEffect, useState, type ReactNode} from "react";
import CardData from "./CardData";
import ActionForm from "../ActionForm";
import {useApiFeedback} from "../ApiFeedback";
import {
    createCard, createCardField, createCardType, deleteCard, deleteCardField, getCard,
    getCardFields, getCards, getCardType, getCardTypes, updateCardField,
    type CardDto, type CardTypeDto, type CardFieldDto, type CardFieldInput, type FieldType,
} from "./card.api";
import {CollaborativeDescription, CollaborativeTitle} from "@/features/cards/CollaborativeDescription";

const panel = "rounded-[10px] bg-(--tonal-a10)";
const input = `${panel} w-full min-w-0 px-4 py-2 text-zinc-100`;
const fieldTypes: Record<FieldType, string> = {STRING: "Texte", NUMBER: "Nombre", CARD: "Carte"};

function uuidFromSlug(slug: string) {
    const uuid = slug.slice(slug.lastIndexOf("--") < 0 ? 0 : slug.lastIndexOf("--") + 2);
    return /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(uuid) ? uuid : null;
}

function itemHref(base: string, type: "card" | "cardtype", title: string, uuid: string) {
    const name = title.normalize("NFD").replace(/\p{Diacritic}/gu, "")
        .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return `${base}/${type}-${name || type}--${uuid}`;
}

export function CardsSkeleton() {
    return (
        <div role="status" className="space-y-3 p-5 motion-safe:animate-pulse">
            <span className="sr-only">Chargement…</span>
            <div aria-hidden className={`${panel} h-9 w-36`}/>
            <div aria-hidden className={`${panel} h-32`}/>
        </div>
    );
}

function ErrorMessage({message}: { message: string }) {
    return <p role="alert" className="text-red-300">{message}</p>;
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

function Screen({back, title, action, children}: {
    back: string; title: string; action?: ReactNode; children: ReactNode;
}) {
    return (
        <section className="min-h-full bg-(--tonal-a0) text-zinc-100">
            <header className="border-b border-white/20 px-5 py-3 lg:hidden">
                <Link href={back} aria-label="Retour" className="inline-block text-2xl">←</Link>
            </header>
            <div className="mx-auto max-w-3xl space-y-6 p-5 lg:max-w-none">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <h1 className="min-w-0 wrap-break-word text-2xl">{title}</h1>
                    {action}
                </div>
                {children}
            </div>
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
                className="w-fit cursor-pointer list-none rounded-xl bg-(--tonal-a10) px-4 py-2 text-sm hover:bg-(--tonal-a20)">{label}</summary>
            <ActionForm label={label} action={async form => {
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
        <ActionForm label={field ? "Enregistrer" : "Ajouter le champ"}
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
            <summary className="cursor-pointer list-none">
                <span className="underline underline-offset-4">Ajouter un champ</span>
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
        <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
                <span className="max-w-[40%] wrap-break-word">{field.field} :</span>
                <span className={`flex-1 px-4 py-2 ${panel}`}>
                    {fieldTypes[field.fieldType]}{field.obligatory ? " · Obligatoire" : ""}
                </span>
                {!editing && <button type="button" disabled={pending}
                                     className="rounded-md bg-(--tonal-a10) px-2 py-1 text-sm hover:bg-(--tonal-a20) disabled:opacity-50"
                                     aria-label={`Modifier le champ ${field.field}`}
                                     onClick={() => setEditing(true)}>Modifier</button>}
                <button className="text-red-300 disabled:opacity-50" type="button" disabled={pending || editing}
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
}>({
    add: async () => {
        throw new Error("Liste des types indisponible.");
    },
    update: () => {
    },
});

export function CardsWorkspace({children}: { children: ReactNode }) {
    const {projectSlug} = useParams<{ projectSlug: string }>();
    const projectUuid = uuidFromSlug(projectSlug);
    if (!projectUuid) return <ErrorMessage message="UUID de projet invalide."/>;
    const base = `/${encodeURIComponent(projectSlug)}/c`;
    return <CardsWorkspaceContent key={projectUuid} projectUuid={projectUuid}
                                  base={base}>{children}</CardsWorkspaceContent>;
}

function CardsWorkspaceContent({projectUuid, base, children}: ProjectScope & { children: ReactNode }) {
    const {cardSlug} = useParams<{ cardSlug?: string }>();
    const [load] = useState(() => (signal: AbortSignal) => getCardTypes(projectUuid, signal));
    const {data, error} = useLoader(load);
    const [changes, setChanges] = useState<Record<string, CardTypeDto>>({});
    const {confirm} = useApiFeedback();
    const types = data && Object.values({
        ...Object.fromEntries(data.map(type => [type.uuid, type])),
        ...changes,
    });
    const navLink = "block rounded-xl bg-(--tonal-a10) px-3 py-2.5 text-center text-sm wrap-break-word hover:bg-(--tonal-a20) aria-[current=page]:bg-(--tonal-a20)";

    return (
        <TypesContext.Provider value={{
            types, error,
            add: async title => {
                const type = await confirm(createCardType(projectUuid, title));
                setChanges(items => ({...items, [type.uuid]: type}));
            },
            update: type => setChanges(items => ({...items, [type.uuid]: type})),
        }}>
            <div
                className="min-h-dvh bg-(--tonal-a0) lg:m-3 lg:grid lg:min-h-[calc(100dvh-1.5rem)] lg:grid-cols-[clamp(9rem,18vw,13rem)_minmax(0,1fr)] lg:rounded-2xl lg:border lg:border-white/20">
                <nav aria-label="Types de cartes" className="hidden space-y-2 border-r border-white/20 p-3 lg:block">
                    <Link href={base} className={navLink} aria-current={!cardSlug ? "page" : undefined}>Toutes les
                        cartes</Link>
                    {error && <ErrorMessage message={error}/>}
                    {!types && !error && <CardsSkeleton/>}
                    {types?.map(type => (
                        <Link key={type.uuid} href={itemHref(base, "cardtype", type.title, type.uuid)}
                              className={navLink}
                              aria-current={cardSlug?.startsWith("cardtype-") && uuidFromSlug(cardSlug) === type.uuid ? "page" : undefined}>
                            {type.title}
                        </Link>
                    ))}
                </nav>
                <div className="min-w-0">{children}</div>
            </div>
        </TypesContext.Provider>
    );
}

function CardsGrid({base, cards}: { base: string; cards: CardDto[] }) {
    return (
        <ul className="grid gap-5 lg:grid-cols-2 lg:gap-6">
            {cards.map(card => (
                <li key={card.uuid} className="min-w-0">
                    <CardData title={card.title} description={card.description ?? ""} uuid={card.uuid}
                              href={itemHref(base, "card", card.title, card.uuid)}/>
                </li>
            ))}
        </ul>
    );
}

function TypesScreen({projectUuid, base}: ProjectScope) {
    const {types, error, add} = useContext(TypesContext);
    const [loadCards] = useState(() => (signal: AbortSignal) => getCards(projectUuid, {signal}));
    const {data: cards, error: cardsError} = useLoader(loadCards);

    return (
        <Screen back={base.slice(0, -2)} title="Fiches du projet"
                action={types && <TitleForm label="Ajouter un type de carte" maxLength={150} save={add}/>}>
            {error && <ErrorMessage message={error}/>}
            {!types && !error && <CardsSkeleton/>}
            {types && (
                <section className="space-y-4 lg:hidden" aria-label="Types de cartes">
                    <h2 className="text-lg">Types de cartes</h2>
                    {!types.length && <p>Aucun type de carte.</p>}
                    <ul className="space-y-5">
                        {types.map(type => (
                            <li key={type.uuid}>
                                <CardData title={type.title} description={type.description ?? ""} uuid={type.uuid}
                                          href={itemHref(base, "cardtype", type.title, type.uuid)}/>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            <div className="hidden lg:block">
                {cardsError && <ErrorMessage message={cardsError}/>}
                {!cards && !cardsError && <CardsSkeleton/>}
                {cards?.length === 0 && <p>Aucune carte dans ce projet.</p>}
                {cards && <CardsGrid base={base} cards={cards}/>}
            </div>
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
    const {update} = useContext(TypesContext);
    const {confirm} = useApiFeedback();
    return (
        <Screen back={base} title={currentTitle}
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
                    <CollaborativeTitle className={input} label="Titre du type de carte"
                                        maxLength={150} disabled={!writable}
                                        value={values.get("title") ?? currentTitle}
                                        setValue={value => setValue("title", value)}/>
                )}
            </CollaborativeDescription>
            <section aria-label="Configuration des champs" className="space-y-4">
                <h2 className="text-lg">Champs</h2>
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
            <section className="space-y-5 border-t border-white/20 pt-5">
                <h2 className="text-lg">Cartes</h2>
                {!currentCards.length && <p>Aucune carte pour ce type.</p>}
                <CardsGrid base={base} cards={currentCards}/>
            </section>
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
    const [liveTitle, setTitle] = useState<string>();
    const [liveFields, setFields] = useState<{fields: CardFieldDto[]; choices: CardDto[]}>();
    const {confirm, fail} = useApiFeedback();
    if (error) return <ErrorMessage message={error}/>;
    if (!data) return <CardsSkeleton/>;
    const {type, card, related} = data;
    const {fields, choices} = liveFields ?? data;
    const title = liveTitle ?? card.title;
    const back = itemHref(base, "cardtype", type.title, type.uuid);

    async function remove() {
        if (!window.confirm(`Supprimer la carte « ${title} » ?`)) return;
        setDeleting(true);
        try {
            await confirm(deleteCard(projectUuid, uuid));
            router.replace(back);
        } catch (error) {
            fail(error);
            setDeleting(false);
        }
    }

    return (
        <Screen back={back} title={title}
                action={<button type="button" disabled={deleting} onClick={remove}
                                className="hidden rounded-xl bg-(--tonal-a10) px-4 py-2 text-sm text-red-300 hover:bg-(--tonal-a20) disabled:opacity-50 lg:inline-flex">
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
                        <CollaborativeTitle className={input} label="Titre de la carte"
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
                <section className="hidden space-y-4 border-t border-white/20 pt-5 lg:block">
                    <h2 className="text-lg">Autres cartes de ce type</h2>
                    <CardsGrid base={base} cards={related}/>
                </section>
            )}
        </Screen>
    );
}

export function CardsScreen() {
    const {projectSlug, cardSlug} = useParams<{ projectSlug: string; cardSlug?: string }>();
    const projectUuid = uuidFromSlug(projectSlug);
    if (!projectUuid) return <ErrorMessage message="UUID de projet invalide."/>;
    const base = `/${encodeURIComponent(projectSlug)}/c`;
    if (!cardSlug) return <TypesScreen key={base} projectUuid={projectUuid} base={base}/>;
    const uuid = uuidFromSlug(cardSlug);
    if (!uuid) return <ErrorMessage message="UUID de carte ou de type invalide."/>;
    return cardSlug.startsWith("cardtype-")
        ? <TypeScreen key={`${base}/${cardSlug}`} projectUuid={projectUuid} base={base} uuid={uuid}/>
        : <CardScreen key={`${base}/${cardSlug}`} projectUuid={projectUuid} base={base} uuid={uuid}/>;
}
