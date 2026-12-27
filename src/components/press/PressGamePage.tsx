"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import { findPressGame, SAMPLE_ID, studioPress } from "@/locales/presskit";
import {
    AssetGrid,
    DownloadButton,
    FactList,
    PRESS_LABELS,
    SampleBadge,
    SHOW_AWARDS_AND_QUOTES,
} from "./shared";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
    return (
        <section id={id} className="scroll-mt-6 border-t border-white/10 pt-10 pb-12">
            <h2 className="font-heading font-bold text-3xl text-white mb-6">{title}</h2>
            {children}
        </section>
    );
}

/**
 * Template for /presskit/<id>/: one game's full press kit. Every section
 * hides itself (and its jump link) when its data is empty.
 */
export default function PressGamePage({ id }: { id: string }) {
    const { locale } = useLanguage();
    const L = PRESS_LABELS[locale];
    const game = findPressGame(locale, id);

    if (!game) {
        return (
            <div className="min-h-screen bg-background text-foreground flex flex-col">
                <SiteNav />
                <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 flex-1">
                    <p className="py-24 text-center text-white/60">{L.not_found}</p>
                </main>
                <SiteFooter />
            </div>
        );
    }

    const contact = (game.contact?.length ? game.contact : studioPress[locale].contact).filter((c) => c.value);
    const showAwards = SHOW_AWARDS_AND_QUOTES && (game.awards.length > 0 || game.quotes.length > 0);

    // Jump links, in page order, only for the sections that render.
    const sections: [string, string, boolean][] = [
        ["facts", L.factsheet, game.facts.some((f) => f.value)],
        ["about", L.about_game, !!game.description],
        ["features", L.features, game.features.length > 0],
        ["videos", L.videos, game.videos.length > 0],
        ["screenshots", L.screenshots, game.screenshots.length > 0],
        ["logos", L.logos, !!game.logos?.length],
        ["awards", L.awards, showAwards],
        ["contact", L.contact, true],
    ];
    const shown = sections.filter(([, , on]) => on);

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <SiteNav />

            <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 flex-1">
                <Link href="/about/#press" className="inline-block mt-4 text-sm text-white/60 hover:text-primary transition-colors">
                    {L.back}
                </Link>

                {/* Hero */}
                <header className="pt-6 pb-10">
                    {id === SAMPLE_ID && <div className="mb-3"><SampleBadge>{L.sample}</SampleBadge></div>}
                    <p className="text-sm font-bold text-primary">{L.title}</p>
                    <h1 className="mt-1 font-heading font-black text-white text-4xl sm:text-6xl">{game.title}</h1>
                    {game.tagline && <p className="mt-3 text-lg sm:text-xl text-white/80 max-w-2xl">{game.tagline}</p>}
                    {game.cover && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={game.cover} alt={game.title} className="mt-8 w-full aspect-[460/215] object-cover rounded-xl border border-white/10" />
                    )}
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                        <nav aria-label={L.nav_label} className="flex flex-wrap gap-2">
                            {shown.map(([sid, label]) => (
                                <a
                                    key={sid}
                                    href={`#${sid}`}
                                    className="rounded-full border border-white/15 px-3.5 py-1.5 text-sm text-white/75 hover:text-white hover:border-white/40 transition-colors"
                                >
                                    {label}
                                </a>
                            ))}
                        </nav>
                        {game.downloadAll && (
                            <a
                                href={game.downloadAll}
                                download
                                className="inline-flex px-4 py-2.5 rounded-lg text-sm font-bold bg-primary text-black hover:bg-white transition-colors"
                            >
                                ↓ {L.download_all}
                            </a>
                        )}
                    </div>
                </header>

                <div className="grid gap-x-12 lg:grid-cols-[280px_1fr]">
                    {/* Factsheet stays in view on wide screens */}
                    <aside id="facts" className="scroll-mt-6 border-t border-white/10 pt-10 pb-12 lg:sticky lg:top-4 lg:self-start">
                        <h2 className="font-heading font-bold text-2xl text-white mb-5">{L.factsheet}</h2>
                        <FactList facts={game.facts} />
                    </aside>

                    <div className="min-w-0">
                        {game.description && (
                            <Section id="about" title={L.about_game}>
                                <p className="text-white/85 leading-relaxed text-base sm:text-lg whitespace-pre-line">{game.description}</p>
                            </Section>
                        )}

                        {game.features.length > 0 && (
                            <Section id="features" title={L.features}>
                                <ul className="flex flex-col gap-2 border-l-2 border-primary/40 pl-4 text-white/85">
                                    {game.features.map((f) => <li key={f}>{f}</li>)}
                                </ul>
                            </Section>
                        )}

                        {game.videos.length > 0 && (
                            <Section id="videos" title={L.videos}>
                                <div className="grid gap-8">
                                    {game.videos.map((v) => (
                                        <div key={v.embed}>
                                            <iframe
                                                src={v.embed}
                                                title={v.title}
                                                className="w-full aspect-video rounded-xl border border-white/10"
                                                allow="encrypted-media; picture-in-picture"
                                                allowFullScreen
                                            />
                                            {(v.note || v.download) && (
                                                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                                    <p className="text-sm text-white/60">{v.note}</p>
                                                    {v.download && <DownloadButton href={v.download} label={L.download} />}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </Section>
                        )}

                        {game.screenshots.length > 0 && (
                            <Section id="screenshots" title={L.screenshots}>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {game.screenshots.map((src, i) => (
                                        <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg border border-white/10 hover:border-primary/60 transition-colors">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={src} alt={`${game.title} — ${L.screenshots} ${i + 1}`} loading="lazy" className="w-full aspect-video object-cover" />
                                        </a>
                                    ))}
                                </div>
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-sm text-white/60">
                                        {[game.screenshotsNote, L.screenshots_note].filter(Boolean).join(" · ")}
                                    </p>
                                    {game.screenshotsZip && <DownloadButton href={game.screenshotsZip} label={L.download_all_short} />}
                                </div>
                            </Section>
                        )}

                        {!!game.logos?.length && (
                            <Section id="logos" title={L.logos}>
                                <AssetGrid assets={game.logos} />
                                {game.logosZip && (
                                    <div className="mt-5">
                                        <DownloadButton href={game.logosZip} label={L.download_all_short} />
                                    </div>
                                )}
                            </Section>
                        )}

                        {showAwards && (
                            <Section id="awards" title={L.awards}>
                                <div className="grid gap-10 md:grid-cols-2">
                                    {game.awards.length > 0 && (
                                        <ul className="flex flex-col gap-1.5 text-white/85">
                                            {game.awards.map((a) => <li key={a}>{a}</li>)}
                                        </ul>
                                    )}
                                    {game.quotes.length > 0 && (
                                        <ul className="flex flex-col gap-4">
                                            {game.quotes.map((q) => (
                                                <li key={q.text}>
                                                    <blockquote className="text-white/85 italic">“{q.text}”</blockquote>
                                                    <p className="mt-1 text-sm text-white/50">
                                                        —{" "}
                                                        {q.href ? (
                                                            <a href={q.href} target="_blank" rel="noopener noreferrer" className="hover:text-primary">{q.source}</a>
                                                        ) : (
                                                            q.source
                                                        )}
                                                    </p>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </Section>
                        )}

                        <Section id="contact" title={L.contact}>
                            <p className="mb-4 text-white/80">{L.contact_intro}</p>
                            <FactList facts={contact} />
                            <p className="mt-8 text-sm text-white/55 leading-relaxed max-w-2xl">{L.usage}</p>
                        </Section>
                    </div>
                </div>
            </main>

            <SiteFooter />
        </div>
    );
}
