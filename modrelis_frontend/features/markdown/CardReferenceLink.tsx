"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getCardFields, getCardType, type CardDto, type CardFieldDto } from "../cards/card.api";
import Icon from "../ui/Icon";
import { LinkActions } from "../ui/ContextLink";
import { useContextMenu } from "../ui/ContextMenu";
import IncomingCardReferences from "./IncomingCardReferences";
import { MarkdownExcerpt } from "./MarkdownPreview";
import styles from "./CardReferenceLink.module.css";

export default function CardReferenceLink({ card, cards, projectUuid, href }: {
    card: CardDto;
    cards: readonly CardDto[];
    projectUuid: string;
    href: string;
}) {
    const id = useId();
    const anchor = useRef<HTMLAnchorElement>(null);
    const popup = useRef<HTMLDivElement>(null);
    const menu = useContextMenu();
    const closeTimer = useRef<number>(undefined);
    const [open, setOpen] = useState(false);
    const [popupHost, setPopupHost] = useState<HTMLElement | null>(null);
    const [requested, setRequested] = useState(false);
    const [typeName, setTypeName] = useState<string>();
    const [fields, setFields] = useState<CardFieldDto[]>([]);
    const values = card.fieldValues ?? [];

    useEffect(() => {
        if (!requested) return;
        const controller = new AbortController();
        const { signal } = controller;
        void getCardType(projectUuid, card.cardTypeUUID, signal).then(type => {
            if (!signal.aborted) setTypeName(type.title);
        }).catch(() => {});
        if (values.length) {
            void getCardFields(projectUuid, card.cardTypeUUID, signal).then(definitions => {
                if (!signal.aborted) setFields(definitions);
            }).catch(() => {});
        }
        return () => controller.abort();
    }, [card.cardTypeUUID, projectUuid, requested, values.length]);

    useEffect(() => () => window.clearTimeout(closeTimer.current), []);

    useLayoutEffect(() => {
        const link = anchor.current;
        const panel = popup.current;
        if (!open || !link || !panel) return;

        function position() {
            if (!link || !panel) return;
            const margin = 12;
            const origin = link.getBoundingClientRect();
            const { width, height } = panel.getBoundingClientRect();
            const right = origin.right + 8;
            const left = origin.left - width - 8;
            const beside = right + width + margin <= innerWidth || left >= margin;
            const x = beside ? (right + width + margin <= innerWidth ? right : left) : origin.left;
            const below = origin.bottom + 8;
            const y = beside ? origin.top : below + height + margin <= innerHeight ? below : origin.top - height - 8;
            panel.style.left = `${Math.max(margin, Math.min(x, innerWidth - width - margin))}px`;
            panel.style.top = `${Math.max(margin, Math.min(y, innerHeight - height - margin))}px`;
        }

        const resize = new ResizeObserver(position);
        const frame = window.requestAnimationFrame(() => {
            if (document.querySelector('[popover="auto"]:popover-open')) {
                setOpen(false);
                return;
            }
            panel.showPopover();
            position();
            resize.observe(panel);
        });
        window.addEventListener("resize", position);
        window.addEventListener("scroll", position, true);
        function escape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                if (panel?.contains(document.activeElement)) link?.focus({ preventScroll: true });
                setOpen(false);
            }
        }
        window.addEventListener("keydown", escape);
        return () => {
            window.cancelAnimationFrame(frame);
            if (panel.matches(":popover-open")) panel.hidePopover();
            resize.disconnect();
            window.removeEventListener("keydown", escape);
            window.removeEventListener("resize", position);
            window.removeEventListener("scroll", position, true);
        };
    }, [open, popupHost]);

    function show() {
        window.clearTimeout(closeTimer.current);
        setPopupHost(anchor.current?.closest<HTMLElement>(".workspace") ?? document.body);
        setRequested(true);
        setOpen(true);
    }

    function scheduleClose() {
        window.clearTimeout(closeTimer.current);
        closeTimer.current = window.setTimeout(() => {
            if (!popup.current?.contains(document.activeElement)) setOpen(false);
        }, 160);
    }

    return (
        <>
            <Link ref={anchor} className="markdown-reference" href={href} aria-controls={open ? id : undefined}
                  onFocus={show} onBlur={scheduleClose} onClick={() => setOpen(false)}
                  onKeyDown={event => {
                      const firstLink = popup.current?.querySelector("a");
                      if (event.key === "ArrowDown" && firstLink) {
                          event.preventDefault();
                          firstLink.focus();
                      }
                  }}
                  onContextMenu={event => {
                      window.clearTimeout(closeTimer.current);
                      setOpen(false);
                      menu.onContextMenu(event);
                  }}
                  onPointerEnter={event => { if (event.pointerType !== "touch") show(); }} onPointerLeave={scheduleClose}>
                {card.title}
            </Link>
            {open && popupHost && createPortal(
            <div id={id} ref={popup} popover="manual" role="dialog" aria-labelledby={`${id}-caption ${id}-title`}
                  className={styles.preview} onPointerEnter={show} onPointerLeave={scheduleClose}
                  onFocus={show} onBlur={scheduleClose} onClick={event => event.stopPropagation()}
                  onContextMenu={event => event.stopPropagation()}>
                <span id={`${id}-caption`} className={styles.caption}><Icon name="cards" /> Aperçu de fiche</span>
                <strong id={`${id}-title`} className={styles.title}>{card.title}</strong>
                {typeName && <span className={styles.type}>{typeName}</span>}
                {card.description && <MarkdownExcerpt source={card.description} />}
                {values.map(({ key, value }) => {
                    if (!value) return null;
                    const isCard = fields.some(field => field.field === key && field.fieldType === "CARD");
                    const label = isCard ? cards.find(item => item.uuid === value)?.title ?? "Fiche indisponible" : value;
                    return <span className={styles.property} key={key}><span>{key}</span><strong>{label}</strong></span>;
                })}
                <IncomingCardReferences projectUuid={projectUuid} cardUuid={card.uuid} cards={cards}
                                        close={() => setOpen(false)}/>
            </div>, popupHost)}
            <LinkActions href={href} label={`Menu de la fiche ${card.title}`} menu={menu} />
        </>
    );
}
