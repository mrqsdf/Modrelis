"use client";

import Link from "next/link";
import {useEffect, useState} from "react";
import {getCardFields, getCards, type CardDto, type CardFieldDto} from "../cards/card.api";
import {pageHref, useProjectPages} from "../pages/ProjectPages";
import {MarkdownPreview} from "./MarkdownPreview";
import {parseReference, remarkModrelisReferences} from "./references";
import {findReferenceTarget, resolveCardField} from "./cardReferences";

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

export function ProjectMarkdownPreview({source}: {source: string}) {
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
    const pages = workspace?.index?.pages ?? [];

    return (
        <MarkdownPreview
            source={source}
            remarkPlugins={[remarkModrelisReferences]}
            components={{
                span({node, children, ...props}) {
                    const raw = node?.properties.dataModrelisReference;
                    const reference = typeof raw === "string" ? parseReference(raw) : null;

                    if (!reference || !workspace) {
                        return <span {...props}>{children}</span>;
                    }

                    const unresolved = <span className="text-zinc-400">{children}</span>;

                    if (reference.kind === "page") {
                        const page = findReferenceTarget(pages, reference.target);
                        return page
                            ? <Link href={pageHref(workspace.projectHref, page)}>{page.title}</Link>
                            : unresolved;
                    }

                    const result = currentIndex && resolveCardReference(currentIndex, reference.target, reference.fields);
                    if (result === undefined) return unresolved;
                    if (typeof result === "string") return <span>{result}</span>;

                    return (
                        <Link href={`${workspace.projectHref}/c/card--${result.uuid}`}>
                            {result.title}
                        </Link>
                    );
                },
            }}
        />
    );
}
