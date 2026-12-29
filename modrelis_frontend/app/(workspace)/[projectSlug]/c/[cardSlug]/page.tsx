
import { Suspense } from "react";
import { CardsScreen, CardsSkeleton } from "@/features/cards/CardsScreen";

export function generateStaticParams() {
    return [{ projectSlug: "project-build-template", cardSlug: "build-template" }];
}

export default function CardPage() {
    return <Suspense fallback={<CardsSkeleton />}><CardsScreen /></Suspense>;
}
