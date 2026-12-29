"use client";

import {createContext, useContext} from "react";
import Markdown, {type Options} from "react-markdown";
import remarkGfm from "remark-gfm";
import { parseReference, remarkModrelisReferences } from "./references";
import {rehypeMarkdownElements} from "./markdownElements";
import styles from "./MarkdownPreview.module.css";

type Props = {
    source: string;
    onTaskToggle?: (from: number, to: number, checked: boolean) => void;
} & Pick<Options, "components" | "remarkPlugins">;

const table: NonNullable<Options["components"]>["table"] = ({children}) => (
    <div className={styles.tableScroll}><table>{children}</table></div>
);

const TaskToggleContext = createContext<Props["onTaskToggle"]>(undefined);

const TaskCheckbox: NonNullable<Options["components"]>["input"] = function TaskCheckbox({node, ...props}) {
    const onTaskToggle = useContext(TaskToggleContext);
    const offset = node?.properties.dataTaskOffset;
    const end = node?.properties.dataTaskEnd;
    if (!onTaskToggle || typeof offset !== "number" || typeof end !== "number") return <input {...props}/>;
    return <input {...props} disabled={false}
                  onChange={event => onTaskToggle(offset, end, event.currentTarget.checked)}/>;
};

const compactComponents: Options["components"] = {
    table,
    span({node, children, ...props}) {
        const raw = node?.properties.dataModrelisReference;
        const reference = typeof raw === "string" ? parseReference(raw) : null;
        return reference
            ? <span className={styles.reference}>{[reference.target, ...reference.fields].join(" › ")}</span>
            : <span {...props}>{children}</span>;
    },
};

export function MarkdownExcerpt({ source, tile = false }: { source: string; tile?: boolean }) {
    return (
        <div className={tile ? `${styles.compact} ${styles.tileExcerpt}` : styles.compact}>
            <Markdown skipHtml remarkPlugins={[remarkGfm, remarkModrelisReferences]} rehypePlugins={[rehypeMarkdownElements]}
                      components={compactComponents}
                      disallowedElements={tile ? ["a", "input", "details", "summary"] : undefined} unwrapDisallowed>
                {source}
            </Markdown>
        </div>
    );
}

export function MarkdownPreview({source, components, remarkPlugins, onTaskToggle}: Props) {
    return (
        <div className={`${styles.full} space-y-3 break-words
                        [&_h1]:text-2xl [&_h1]:font-semibold
                        [&_h2]:text-xl [&_h2]:font-semibold
                        [&_h3]:text-lg [&_h3]:font-semibold
                        [&_h4]:text-base [&_h4]:font-semibold
                        [&_ul]:list-disc [&_ol]:list-decimal
                        [&_ul]:pl-6 [&_ol]:pl-6
                        [&_a]:underline [&_pre]:overflow-x-auto
                        [&_pre]:rounded-lg [&_pre]:bg-(--hover) [&_pre]:p-3`}>
            <TaskToggleContext.Provider value={onTaskToggle}>
                <Markdown
                    skipHtml
                    components={{table, input: TaskCheckbox, ...components}}
                    remarkPlugins={[remarkGfm, ...(remarkPlugins ?? [])]}
                    rehypePlugins={[rehypeMarkdownElements]}
                >
                    {source}
                </Markdown>
            </TaskToggleContext.Provider>
        </div>
    );
}
