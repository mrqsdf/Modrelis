import type {Element, ElementContent, Root, RootContent} from "hast";
import type {Plugin} from "unified";

export const markdownColors = {
    red: "--danger",
    green: "--markdown-green",
    blue: "--markdown-blue",
    orange: "--markdown-orange",
    purple: "--accent",
};

export const markdownColorNames = Object.keys(markdownColors) as (keyof typeof markdownColors)[];

const inlineMarker = new RegExp(`:color\\[(${markdownColorNames.join("|")})\\]\\{|:u\\{|[{}]`, "g");
const taskMarker = /^(?:[-+*]|\d{1,9}[.)])(?:[ \t]+|[ \t]*\r?\n[ \t>]*)(\[(?:[ xX\t]|\r?\n[ \t>]*)\])/;
const detailsTaskMarker = /^:::details[ \t]+\[([ xX])\][ \t]+/;
const titleTaskMarker = /^\[[ xX]\][ \t]+/;

function formatInline(children: RootContent[]): RootContent[] {
    if (!children.some(child => child.type === "text" && /:color\[|:u\{/.test(child.value))) return children;
    const output: RootContent[] = [];
    const formats: {opening: string; element: Element; braces: number}[] = [];

    function appendText(value: string) {
        if (value) (formats.at(-1)?.element.children ?? output).push({type: "text", value});
    }

    for (const child of children) {
        if (child.type !== "text") {
            if (child.type === "doctype") output.push(child);
            else (formats.at(-1)?.element.children ?? output).push(child);
            continue;
        }
        let end = 0;
        for (const match of child.value.matchAll(inlineMarker)) {
            appendText(child.value.slice(end, match.index));
            const [marker, color] = match;
            const format = formats.at(-1);
            if (marker === "}" && format && format.braces === 0) {
                formats.pop();
                (formats.at(-1)?.element.children ?? output).push(format.element);
            } else if (marker === "{" || marker === "}") {
                if (format) format.braces += marker === "{" ? 1 : -1;
                appendText(marker);
            } else {
                const properties = color ? {style: `color: var(${markdownColors[color as keyof typeof markdownColors]})`} : {};
                formats.push({
                    opening: marker, braces: 0,
                    element: {type: "element", tagName: color ? "span" : "u", properties, children: []},
                });
            }
            end = match.index + marker.length;
        }
        appendText(child.value.slice(end));
    }
    for (const format of formats) output.push({type: "text", value: format.opening}, ...format.element.children);
    return output;
}

function decorateTask(item: Element, source: string) {
    const start = item.position?.start.offset;
    if (start === undefined || !Array.isArray(item.properties.className)
        || !item.properties.className.includes("task-list-item")) return;
    const marker = taskMarker.exec(source.slice(start));
    if (!marker) return;

    const first = item.children.find(child => child.type !== "text" || child.value.trim());
    const input = first?.type === "element" && first.tagName === "p" ? first.children[0] : first;
    if (input?.type !== "element" || input.tagName !== "input" || input.properties.type !== "checkbox") return;
    const label = source.slice(start + marker[0].length).split(/\r?\n/, 1)[0].trim();
    setTaskRange(input, start + marker[0].indexOf("[") + 1, start + marker[0].length - 1, label);
}

function setTaskRange(input: Element, from: number, to: number, label: string) {
    input.properties.dataTaskOffset = from;
    input.properties.dataTaskEnd = to;
    input.properties.ariaLabel = label || "Tâche";
}

function detailsSummary(opening: Element, title: string, source: string): Element {
    const start = opening.position?.start.offset;
    const task = start === undefined ? null : detailsTaskMarker.exec(source.slice(start));
    const label = task ? title.replace(titleTaskMarker, "") : title;
    const children = formatInline([{type: "text", value: label}]).filter(child => child.type !== "doctype");
    if (task && start !== undefined && label !== title) {
        const from = start + task[0].indexOf("[") + 1;
        const input: Element = {
            type: "element", tagName: "input",
            properties: {type: "checkbox", checked: task[1] !== " ", disabled: true},
            children: [],
        };
        setTaskRange(input, from, from + 1, label);
        children.unshift(input, {type: "text", value: " "});
    }
    return {type: "element", tagName: "summary", properties: {}, children};
}

export const rehypeMarkdownElements: Plugin<[], Root> = () => (tree, file) => {
    const source = String(file.value);

    function decorate(parent: Root | Element) {
        if (parent.type === "element" && ["pre", "code"].includes(parent.tagName)) return;
        const blocks: {opening: Element; title: string; children: ElementContent[]}[] = [];
        const output: RootContent[] = [];

        for (const child of parent.children) {
            const block = blocks.at(-1);
            const marker = child.type === "element" && child.tagName === "p" && child.children.length === 1
                && child.children[0].type === "text" ? child.children[0].value : "";
            const title = /^:::details[ \t]+([^\r\n]+)$/.exec(marker)?.[1].trim();

            if (title && child.type === "element") {
                blocks.push({opening: child, title, children: []});
                continue;
            }

            if (marker === ":::" && block) {
                blocks.pop();
                const details: Element = {
                    type: "element", tagName: "details", properties: {}, position: block.opening.position,
                    children: [
                        detailsSummary(block.opening, block.title, source),
                        ...block.children,
                    ],
                };
                (blocks.at(-1)?.children ?? output).push(details);
                continue;
            }

            if (child.type === "element") {
                if (child.tagName === "li") decorateTask(child, source);
                decorate(child);
            }
            if (block && child.type !== "doctype") {
                block.children.push(child);
            } else {
                output.push(child);
            }
        }

        for (const block of blocks) output.push(block.opening, ...block.children);
        const formatted = formatInline(output);
        if (parent.type === "root") parent.children = formatted;
        else parent.children = formatted.filter(child => child.type !== "doctype");
    }

    decorate(tree);
};
