import type { Metadata } from "next";
import { OG_IMAGE } from "@/lib/ogImage";
import { notFound } from "next/navigation";
import PressGamePage from "@/components/press/PressGamePage";
import { findPressGame, SAMPLE_ID, templatedPressIds } from "@/locales/presskit";

// One page per game in presskit.ts (static export). Games with a hand-made
// folder under src/app/presskit/ are served by that folder instead.
export const dynamicParams = false;

const isDev = process.env.NODE_ENV !== "production";

export function generateStaticParams() {
    // The sample id keeps the list non-empty: a static export fails on a
    // dynamic route with no params. Its page is a 404 outside dev.
    return templatedPressIds().map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;
    const game = findPressGame("en", id);
    if (!game || (id === SAMPLE_ID && !isDev)) return {};
    return {
        title: `${game.title} — Press Kit`,
        description: game.tagline || `Press kit for ${game.title}: factsheet, screenshots, videos and logos.`,
        alternates: { canonical: `/presskit/${id}/` },
        robots: id === SAMPLE_ID ? { index: false, follow: false } : undefined,
        openGraph: {
            title: `${game.title} — Press Kit | ULSOME`,
            url: `/presskit/${id}/`,
            images: game.cover ? [game.cover] : [OG_IMAGE],
        },
    };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (id === SAMPLE_ID && !isDev) notFound();
    return <PressGamePage id={id} />;
}
