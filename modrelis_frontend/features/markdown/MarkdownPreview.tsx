import Markdown, {type Options} from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = {
    source: string;
} & Pick<Options, "components" | "remarkPlugins">;

export function MarkdownPreview({source, components, remarkPlugins}: Props) {
    return (
        <div className="space-y-3 break-words
                        [&_h1]:text-2xl [&_h1]:font-semibold
                        [&_h2]:text-xl [&_h2]:font-semibold
                        [&_h3]:text-lg [&_h3]:font-semibold
                        [&_ul]:list-disc [&_ol]:list-decimal
                        [&_ul]:pl-6 [&_ol]:pl-6
                        [&_a]:underline [&_pre]:overflow-x-auto
                        [&_pre]:rounded-lg [&_pre]:bg-(--tonal-a20) [&_pre]:p-3">
            <Markdown
                skipHtml
                components={components}
                remarkPlugins={[remarkGfm, ...(remarkPlugins ?? [])]}
            >
                {source}
            </Markdown>
        </div>
    );
}
