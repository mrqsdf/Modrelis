import type {Literal, Parent, Root} from "mdast";
import {fromMarkdown as parseMarkdown, type Extension as MdastExtension} from "mdast-util-from-markdown";
import type {
    Code, Construct, Effects, Extension, State, Tokenizer,
} from "micromark-util-types";
import remarkGfm from "remark-gfm";
import {unified, type Plugin} from "unified";

interface ModrelisReference extends Literal {
    type: "modrelisReference";
}

declare module "mdast" {
    interface RootContentMap {
        modrelisReference: ModrelisReference;
    }

    interface PhrasingContentMap {
        modrelisReference: ModrelisReference;
    }
}

declare module "micromark-util-types" {
    interface TokenTypeMap {
        modrelisReference: "modrelisReference";
        modrelisFieldSuffix: "modrelisFieldSuffix";
    }
}

const AT = "@".charCodeAt(0);
const DOT = ".".charCodeAt(0);
const OPEN = "[".charCodeAt(0);
const CLOSE = "]".charCodeAt(0);

function readLabel(effects: Effects, next: State, nok: State): State {
    let hasText = false;

    return function read(code) {
        if (code === CLOSE && hasText) {
            effects.consume(code);
            return next;
        }
        if (code === null || code < 0 || code === OPEN || code === CLOSE) {
            return nok(code);
        }

        if (code !== 32) hasText = true;
        effects.consume(code);
        return read;
    };
}

const fieldSuffix: Construct = {
    tokenize(effects, ok, nok) {
        return start;

        function start(code: Code): State | undefined {
            if (code !== DOT) return nok(code);
            effects.enter("modrelisFieldSuffix");
            effects.consume(code);
            return bracket;
        }

        function bracket(code: Code): State | undefined {
            if (code !== OPEN) return nok(code);
            effects.consume(code);
            return readLabel(effects, finish, nok);
        }

        function finish(code: Code): State | undefined {
            effects.exit("modrelisFieldSuffix");
            return ok(code);
        }
    },
};

const tokenizeReference: Tokenizer = (effects, ok, nok) => {
    const readFieldSuffix = effects.attempt(fieldSuffix, readNextField, finish);
    return start;

    function readNextField(code: Code) {
        return readFieldSuffix(code);
    }

    function start(code: Code): State | undefined {
        if (code !== AT) return nok(code);
        effects.enter("modrelisReference");
        effects.consume(code);
        return readKind;
    }

    function readKind(code: Code): State | undefined {
        if (code === "c".charCodeAt(0)) {
            return readPrefix("card[", readFieldSuffix)(code);
        }
        if (code === "p".charCodeAt(0)) {
            return readPrefix("page[", finish)(code);
        }
        return nok(code);
    }

    function readPrefix(prefix: string, next: State): State {
        let index = 0;

        return function read(code) {
            if (code !== prefix.charCodeAt(index)) return nok(code);
            effects.consume(code);
            index++;
            return index === prefix.length ? readLabel(effects, next, nok) : read;
        };
    }

    function finish(code: Code): State | undefined {
        effects.exit("modrelisReference");
        return ok(code);
    }
};

const syntax: Extension = {
    text: {
        [AT]: {name: "modrelisReference", tokenize: tokenizeReference},
    },
};

const fromMarkdown: MdastExtension = {
    exit: {
        modrelisReference(token) {
            const raw = this.sliceSerialize(token);
            this.enter({
                type: "modrelisReference",
                value: raw,
                data: {
                    hName: "span",
                    hProperties: {dataModrelisReference: raw},
                    hChildren: [{type: "text", value: raw}],
                },
            }, token);
            this.exit(token);
        },
    },
};

function preserveLinkLabels(parent: Parent, insideLink = false) {
    const linked = insideLink || parent.type === "link" || parent.type === "linkReference";

    for (const [index, node] of parent.children.entries()) {
        if (linked && node.type === "modrelisReference") {
            parent.children[index] = {type: "text", value: node.value};
        } else if ("children" in node) {
            preserveLinkLabels(node, linked);
        }
    }
}

type ReferenceParserData = {
    micromarkExtensions?: Extension[];
    fromMarkdownExtensions?: MdastExtension[];
};

export const remarkModrelisReferences: Plugin<[], Root> = function () {
    const data = this.data() as ReferenceParserData;

    (data.micromarkExtensions ??= []).push(syntax);
    (data.fromMarkdownExtensions ??= []).push(fromMarkdown);

    return tree => preserveLinkLabels(tree);
};

export function parseReference(raw: string) {
    const match = /^@(card|page)\[([^[\]\r\n]+)\]((?:\.\[[^[\]\r\n]+\])*)$/.exec(raw);
    if (!match) return null;

    const [, kind, target, suffix] = match;
    const fields = Array.from(suffix.matchAll(/\.\[([^[\]\r\n]+)\]/g), field => field[1].trim());
    if (!target.trim() || fields.some(field => !field) || (kind === "page" && fields.length)) return null;
    return {kind, target: target.trim(), fields};
}

export const displayCardField = "display_card";

export const remarkDisplayCard: Plugin<[], Root> = () => tree => {
    function markEmbeds(parent: Parent) {
        for (const node of parent.children) {
            if (node.type === "paragraph" && node.children.length === 1) {
                const child = node.children[0];
                if (child.type !== "modrelisReference") continue;
                const reference = parseReference(child.value);
                if (reference?.kind === "card" && reference.fields.at(-1) === displayCardField) {
                    node.data = {
                        hName: "div",
                        hProperties: {dataModrelisEmbed: child.value},
                        hChildren: [{type: "text", value: child.value}],
                    };
                }
            } else if ("children" in node) {
                markEmbeds(node);
            }
        }
    }

    markEmbeds(tree);
};

const referenceParser = unified().use(remarkGfm).use(remarkModrelisReferences).freeze();

export function getCardReferenceTargets(source: string) {
    const targets = new Set<string>();
    if (!source.includes("@card[")) return targets;

    const data = referenceParser.data() as ReferenceParserData;
    const tree = parseMarkdown(source, {
        extensions: data.micromarkExtensions,
        mdastExtensions: data.fromMarkdownExtensions,
    });
    preserveLinkLabels(tree);

    function collect(parent: Parent) {
        for (const node of parent.children) {
            if (node.type === "modrelisReference") {
                const reference = parseReference(node.value);
                if (reference?.kind === "card") targets.add(reference.target);
            } else if ("children" in node) {
                collect(node);
            }
        }
    }

    collect(tree);
    return targets;
}
