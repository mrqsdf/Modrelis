
interface CardFieldProps {
    name: string;
    type: string;
}

function CardFieldData({ name, type }: CardFieldProps) {
    return (
        <div className="flex w-full items-center gap-3 text-[22px] leading-8 text-zinc-100 sm:gap-7">
            <p className="max-w-[40%] shrink-0 wrap-break-word">{name} :</p>
            <p className="flex min-h-16 min-w-0 flex-1 items-center rounded-[10px] bg-(--tonal-a10) px-4 py-3 wrap-break-word sm:px-14">
                {type}
            </p>
        </div>
    );
}

export default CardFieldData;
