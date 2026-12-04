
import { Suspense } from "react";
import { CardsScreen, CardsSkeleton } from "@/features/cards/CardsScreen";

export default function CardsPage() {
    return <Suspense fallback={<CardsSkeleton />}><CardsScreen /></Suspense>;
}
