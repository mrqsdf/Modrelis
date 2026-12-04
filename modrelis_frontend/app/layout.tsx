import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ApiFeedbackProvider } from "@/features/ApiFeedback";
import "./globals.css";

export const metadata: Metadata = {
    title: "Modrelis",
    description: "Projets, cartes et types de cartes",
};

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="fr" className="antialiased">
            <body className="min-h-dvh bg-background text-foreground">
                <ApiFeedbackProvider>{children}</ApiFeedbackProvider>
            </body>
        </html>
    );
}
