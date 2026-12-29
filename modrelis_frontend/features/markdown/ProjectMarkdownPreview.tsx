"use client";

import Link from "next/link";
import {useEffect, useMemo, useState} from "react";
import type {Components} from "react-markdown";
import {getCardFields, getCards, type CardDto, type CardFieldDto} from "../cards/card.api";
import {pageHref, useProjectPages} from "../pages/ProjectPages";
import {MarkdownPreview} from "./MarkdownPreview";
import {parseReference, remarkDisplayCard, remarkModrelisReferences} from "./references";
import {findReferenceTarget, resolveCardField} from "./cardReferences";
import CardReferenceLink from "./CardReferenceLink";
import styles from "./MarkdownPreview.module.css";

type CardIndex = {
    projectUuid: string;
    cards: CardDto[];
    fieldsByType?: Map<string, CardFieldDto[] | undefined>;
};

function resolveCardReference(index: CardIndex, target: string, fields: string[]) {
    let result: CardDto | string | undefined = findReferenceTarget(index.cards, target);
    for (const field of fields) {
        if (!result || typeof result === "string") return undefined;
        const definitions = index.fieldsByType?.get(result.cardTypeUUID);
        if (!definitions) return undefined;
        result = resolveCardField(index.cards, result, definitions, field);
    }
    return result;
}

type Props = {
    source: string;
    onTaskToggle?: (from: number, to: number, checked: boolean) => void;
};

export function ProjectMarkdownPreview({source, onTaskToggle}: Props) {
    const workspace = useProjectPages();
    const projectUuid = workspace?.projectUuid;
    const needsCards = source.includes("@card[");
    const needsFields = needsCards && source.includes(".[");
    const [cardIndex, setCardIndex] = useState<CardIndex>();

    useEffect(() => {
        if (!projectUuid || !needsCards) return;

        const controller = new AbortController();
        void getCards(projectUuid, {signal: controller.signal})
            .then(async cards => {
                if (controller.signal.aborted) return;
                setCardIndex({projectUuid, cards});
                if (!needsFields) return;

                const types = new Set(cards.map(card => card.cardTypeUUID));
                const entries = await Promise.all(Array.from(types, async typeUuid => {
                    const fields = await getCardFields(projectUuid, typeUuid, controller.signal)
                        .catch(() => undefined);
                    return [typeUuid, fields] as const;
                }));
                if (!controller.signal.aborted) {
                    setCardIndex({projectUuid, cards, fieldsByType: new Map(entries)});
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) setCardIndex({projectUuid, cards: []});
            });

        return () => controller.abort();
    }, [projectUuid, needsCards, needsFields]);

    const currentIndex = cardIndex?.projectUuid === projectUuid ? cardIndex : undefined;
    return <ProjectMarkdown source={source} onTaskToggle={onTaskToggle} workspace={workspace} index={currentIndex}/>;
}

const noAncestors: readonly string[] = [];

function ProjectMarkdown({source, onTaskToggle, workspace, index, ancestors = noAncestors}: Props & {
    workspace: ReturnType<typeof useProjectPages>;
    index?: CardIndex;
    ancestors?: readonly string[];
}) {
    const components = useMemo<Components>(() => ({
        div({node, children, ...props}) {
            const raw = node?.properties.dataModrelisEmbed;
            const reference = typeof raw === "string" ? parseReference(raw) : null;
            if (!reference || !workspace) return <div {...props}>{children}</div>;

            const card = index && resolveCardReference(index, reference.target, reference.fields.slice(0, -1));
            if (!card || typeof card === "string") {
                return <div className="text-(--muted)">{children}</div>;
            }

            const href = `${workspace.projectHref}/c/card--${card.uuid}`;
            const canExpand = !ancestors.includes(card.uuid) && ancestors.length < 8;
            return (
                <div className={styles.embeddedCard}>
                    <Link className="markdown-reference" href={href}>{card.title}</Link>
                    {card.description && canExpand && (
                        <ProjectMarkdown source={card.description} workspace={workspace}
                                         index={index} ancestors={[...ancestors, card.uuid]}/>
                    )}
                </div>
            );
        },
        span({node, children, ...props}) {
            const raw = node?.properties.dataModrelisReference;
            const reference = typeof raw === "string" ? parseReference(raw) : null;

            if (!reference || !workspace) {
                return <span {...props}>{children}</span>;
            }

            const unresolved = <span className="text-(--muted)">{children}</span>;

            if (reference.kind === "page") {
                const page = findReferenceTarget(workspace.index?.pages ?? [], reference.target);
                return page
                    ? <Link className="markdown-reference" href={pageHref(workspace.projectHref, page)}>{page.title}</Link>
                    : unresolved;
            }

            if (!index) return unresolved;
            const result = resolveCardReference(index, reference.target, reference.fields);
            if (result === undefined) return unresolved;
            if (typeof result === "string") return <span>{result}</span>;

            return (
                <CardReferenceLink key={result.uuid} card={result} cards={index.cards}
                                   projectUuid={workspace.projectUuid}
                                   href={`${workspace.projectHref}/c/card--${result.uuid}`}/>
            );
        },
    }), [workspace, index, ancestors]);

    return (
        <MarkdownPreview
            source={source}
            onTaskToggle={onTaskToggle}
            remarkPlugins={[remarkModrelisReferences, remarkDisplayCard]}
            components={components}
        />
    );
}
