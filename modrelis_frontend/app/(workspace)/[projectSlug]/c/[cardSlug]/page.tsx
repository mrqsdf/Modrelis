
import { Suspense } from "react";
import { CardsScreen, CardsSkeleton } from "@/features/cards/CardsScreen";

export default function CardPage() {
    return <Suspense fallback={<CardsSkeleton />}><CardsScreen /></Suspense>;
}
