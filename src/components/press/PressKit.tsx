"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { studioPress, pressGameHref, STUDIO_LOGOS_ZIP } from "@/locales/presskit";
import { AssetGrid, DownloadButton, FactList, PRESS_LABELS, SectionTitle } from "./shared";
import KitCard from "./KitCard";

/** Studio press kit: the body of /presskit/. */
export default function PressKit() {
    const { locale } = useLanguage();
    const L = PRESS_LABELS[locale];
    const press = studioPress[locale];
    const contact = press.contact.filter((c) => c.value);

    return (
        <section className="w-full">
            <Link href="/about/#press" className="inline-block mt-4 text-sm text-white/60 hover:text-primary transition-colors">
                {L.back}
            </Link>
            <header className="pt-6">
                <p className="text-sm font-bold text-primary">{L.title}</p>
                <h1 className="mt-1 font-heading font-black text-white text-4xl sm:text-5xl">{L.studio_kit}</h1>
                <p className="mt-3 text-white/75 text-base sm:text-lg max-w-2xl">{L.intro}</p>
            </header>

            <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div className="grid gap-8 content-start">
                    <div>
                        <SectionTitle>{L.factsheet}</SectionTitle>
                        <FactList facts={press.facts} />
                    </div>
                    {contact.length > 0 && (
                        <div>
                            <SectionTitle>{L.contact}</SectionTitle>
                            <FactList facts={contact} />
                        </div>
                    )}
                </div>
                <div>
                    <SectionTitle>{L.description}</SectionTitle>
                    <p className="text-white/85 leading-relaxed whitespace-pre-line">{press.description}</p>
                </div>
            </div>

            <div className="mt-12">
                <SectionTitle>{L.logos}</SectionTitle>
                <p className="-mt-1 mb-4 text-sm text-white/55">{L.logos_note}</p>
                <AssetGrid assets={press.logos} />
                <div className="mt-5">
                    <DownloadButton href={STUDIO_LOGOS_ZIP} label={L.download_all_short} />
                </div>
            </div>

            <div className="mt-12">
                <SectionTitle>{L.games}</SectionTitle>
                {press.games.length === 0 && (
                    <div className="mb-6 rounded-xl border border-dashed border-white/15 p-8 text-center text-white/60 text-sm">
                        {L.games_empty}
                    </div>
                )}
                <div className="grid gap-5 sm:grid-cols-2">
                    {press.games.map((g) => (
                        <KitCard key={g.id} id={`press-${g.id}`} href={pressGameHref(g)} title={g.title} tagline={g.tagline} cover={g.cover} label={L.open_kit} />
                    ))}
                </div>
            </div>
        </section>
    );
}
