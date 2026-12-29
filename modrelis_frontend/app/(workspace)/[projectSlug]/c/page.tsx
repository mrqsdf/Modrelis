
import { Suspense } from "react";
import { CardsScreen, CardsSkeleton } from "@/features/cards/CardsScreen";

export function generateStaticParams() {
    return [{ projectSlug: "project-build-template" }];
}

export default function CardsPage() {
    return <Suspense fallback={<CardsSkeleton />}><CardsScreen /></Suspense>;
}
