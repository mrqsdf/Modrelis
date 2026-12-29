"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { useApiFeedback } from "../ApiFeedback";
import ContextMenu, { useContextMenu } from "./ContextMenu";
import Icon from "./Icon";

export function CopyLinkAction({ href, onSelect }: { href: string; onSelect: () => void }) {
    const { succeed, fail } = useApiFeedback();
    return (
        <button type="button" className="workspace-nav" onClick={async () => {
            onSelect();
            try {
                await navigator.clipboard.writeText(new URL(href, window.location.origin).href);
                succeed("Lien copié.");
            } catch (error) {
                fail(error);
            }
        }}>
            <Icon name="link" /> Copier le lien
        </button>
    );
}

export function LinkActions({ href, label, menu, children }: {
    href: string;
    label: string;
    menu: ReturnType<typeof useContextMenu>;
    children?: ReactNode;
}) {
    return (
        <ContextMenu menu={menu} label={label} trigger={false}>
            <Link href={href} className="workspace-nav" onClick={menu.close}><Icon name="chevron" /> Ouvrir</Link>
            <CopyLinkAction href={href} onSelect={menu.close} />
            {children}
        </ContextMenu>
    );
}

export default function ContextLink({ href, menuLabel, actions, ...linkProps }: Omit<ComponentProps<typeof Link>, "href" | "onContextMenu"> & {
    href: string;
    menuLabel: string;
    actions?: (close: () => void) => ReactNode;
}) {
    const menu = useContextMenu();
    return (
        <>
            <Link {...linkProps} href={href} onContextMenu={menu.onContextMenu} />
            <LinkActions href={href} label={menuLabel} menu={menu}>{actions?.(menu.close)}</LinkActions>
        </>
    );
}
