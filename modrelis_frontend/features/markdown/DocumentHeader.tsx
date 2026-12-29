import type { ReactNode } from "react";
import Icon from "../ui/Icon";
import styles from "./Document.module.css";

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" });

export default function DocumentHeader({ kind, createdAt, updatedAt, memberCount, children }: {
    kind: "project" | "page";
    createdAt?: string;
    updatedAt: string;
    memberCount?: number;
    children: ReactNode;
}) {
    return (
        <header className={styles.header}>
            <div className={styles.documentIcon}><Icon name={kind === "project" ? "folder" : "file"} /></div>
            <p className={styles.eyebrow}>{kind === "project" ? "Projet" : "Documentation"}</p>
            <h1 className={styles.title}>{children}</h1>
            <div className={styles.metadata}>
                {createdAt && <span>Créé le <time dateTime={createdAt}>{dateFormat.format(new Date(createdAt))}</time></span>}
                <span>
                    <Icon name="clock" /> Mis à jour le <time dateTime={updatedAt}>{dateFormat.format(new Date(updatedAt))}</time>
                </span>
                {typeof memberCount === "number" && (
                    <span><Icon name="users" /> {memberCount} {memberCount === 1 ? "membre" : "membres"}</span>
                )}
            </div>
        </header>
    );
}
