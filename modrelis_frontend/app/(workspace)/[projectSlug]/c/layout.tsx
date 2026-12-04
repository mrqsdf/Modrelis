import type { ReactNode } from "react";
import { Suspense } from "react";
import { CardsSkeleton, CardsWorkspace } from "@/features/cards/CardsScreen";

export default function CardsLayout({ children }: { children: ReactNode }) {
    return (
        <Suspense fallback={<CardsSkeleton />}>
            <CardsWorkspace>{children}</CardsWorkspace>
        </Suspense>
    );
}
