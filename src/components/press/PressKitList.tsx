"use client";

import { useLanguage } from "@/lib/i18n";
import { studioPress, pressGameHref } from "@/locales/presskit";
import { PRESS_LABELS } from "./shared";
import KitCard from "./KitCard";

/**
 * Every press kit, as cards: the studio's first, then one per game. Shown on
 * /about/, the hub for press (like a publisher's list of press kits).
 */
export default function PressKitList() {
    const { locale } = useLanguage();
    const L = PRESS_LABELS[locale];
    const games = studioPress[locale].games;

    return (
        <section id="press" className="w-full max-w-4xl mt-16 scroll-mt-8">
            <h2 className="font-heading font-bold text-3xl text-white">{L.title}</h2>
            <p className="mt-2 text-white/65 text-sm max-w-2xl">{L.intro}</p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <KitCard
                    href="/presskit/"
                    title={L.studio_kit}
                    tagline={L.about_link_note}
                    logo="/images/ulsome-logo-full-mono.png"
                    label={L.open_kit}
                />
                {games.map((g) => (
                    <KitCard key={g.id} id={`press-${g.id}`} href={pressGameHref(g)} title={g.title} tagline={g.tagline} cover={g.cover} label={L.open_kit} />
                ))}
            </div>
        </section>
    );
}
