"use client";

import { useId, type MouseEvent, type ReactNode } from "react";
import Icon from "./Icon";
import styles from "./ContextMenu.module.css";

export function useContextMenu() {
    const id = useId();

    function open(x: number, y: number) {
        const menu = document.getElementById(id);
        if (!menu) return;
        if (!menu.matches(":popover-open")) menu.showPopover();
        const { width, height } = menu.getBoundingClientRect();
        menu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - width - 8))}px`;
        menu.style.top = `${Math.max(8, Math.min(y, window.innerHeight - height - 8))}px`;
        menu.querySelector<HTMLElement>("a[href], button:not(:disabled)")?.focus({ preventScroll: true });
    }

    function close() {
        document.getElementById(id)?.hidePopover();
    }

    return {
        id,
        open,
        close,
        onContextMenu: (event: MouseEvent<HTMLElement>) => {
            if (event.defaultPrevented) return;
            event.preventDefault();
            event.stopPropagation();
            const origin = event.currentTarget.getBoundingClientRect();
            open(event.clientX || origin.left, event.clientY || origin.bottom);
        },
        toggle: (x: number, y: number) => {
            if (document.getElementById(id)?.matches(":popover-open")) close();
            else open(x, y);
        },
    };
}

export default function ContextMenu({ menu, label, children, trigger = true }: {
    menu: ReturnType<typeof useContextMenu>;
    label: string;
    children: ReactNode;
    trigger?: boolean;
}) {
    return (
        <>
            {trigger && <button type="button" className="workspace-icon-button" aria-label={label} popoverTarget={menu.id}
                    onClick={event => {
                        event.preventDefault();
                        const { left, bottom } = event.currentTarget.getBoundingClientRect();
                        menu.toggle(left, bottom + 4);
                    }}>
                <Icon name="more" />
            </button>}
            <span id={menu.id} popover="auto" role="group" aria-label={label} className={styles.menu}>
                {children}
            </span>
        </>
    );
}
