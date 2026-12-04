import Link from "next/link";

interface CardDataProps {
    title: string;
    description: string;
    uuid: string;
    href?: string;
}

function CardData({ title, description, uuid, href = `/cards/${uuid}` }: CardDataProps) {
    return (
        <Link
            href={href}
            className="flex h-full w-full flex-col items-start gap-2.5 text-zinc-100 lg:rounded-2xl lg:bg-(--tonal-a10) lg:p-3 lg:hover:ring-1 lg:hover:ring-white/25"
        >
            <h2 className="max-w-full rounded-[5px] bg-(--tonal-a10) p-2.5 text-[28px] leading-9 wrap-break-word lg:bg-(--tonal-a20) lg:text-sm lg:leading-5">
                {title}
            </h2>
            <p className="min-h-32 w-full flex-1 rounded-[10px] bg-(--tonal-a10) p-2.5 text-[22px] leading-8 whitespace-pre-wrap wrap-break-word lg:min-h-20 lg:bg-(--tonal-a20) lg:text-sm lg:leading-5">
                {description}
            </p>
        </Link>
    );
}

export default CardData;
