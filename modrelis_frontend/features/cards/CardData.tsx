import ContextLink from "../ui/ContextLink";
import { MarkdownExcerpt } from "../markdown/MarkdownPreview";
import Icon from "../ui/Icon";
import styles from "./Cards.module.css";

interface CardDataProps {
    title: string;
    description: string;
    uuid: string;
    href?: string;
    kind?: "card" | "type";
    badge?: string;
}

function CardData({ title, description, uuid, href = `/cards/${uuid}`, kind = "card", badge }: CardDataProps) {
    return (
        <ContextLink href={href} className={styles.tile} menuLabel={`Menu ${kind === "type" ? "du type" : "de la fiche"} ${title}`}>
            <Icon name={kind === "type" ? "layers" : "cards"} />
            <h3 className={styles.tileTitle}>{title}</h3>
            {badge && <span className={styles.badge}>{badge}</span>}
            {description && <MarkdownExcerpt source={description} tile />}
        </ContextLink>
    );
}

export default CardData;
