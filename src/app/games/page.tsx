"use client";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import type { Game, GameCategory, GameLink } from "@/locales/dictionary";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import { gameCover } from "@/lib/gameCover";
import { recordPlay, usePlayCounts } from "@/lib/playCounts";

// In-development titles first (Forma Setback is live on Steam), then playable prototypes.
const CATEGORY_ORDER: GameCategory[] = ["developing", "prototype", "past"];

function LinkButton({ link, label, onPlay }: { link: GameLink; label: string; onPlay?: () => void }) {
    const isInternal = link.url.startsWith("/");
    const primary = link.platform === "web" || link.platform === "steam";
    return (
        <a
            href={link.url}
            onClick={link.platform === "web" ? onPlay : undefined}
            target={isInternal ? undefined : "_blank"}
            rel={isInternal ? undefined : "noopener noreferrer"}
            className={`inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-bold transition-colors ${primary
                ? "bg-primary text-black hover:bg-white"
                : "border border-white/25 text-white/90 hover:border-white/60 hover:text-white"
                }`}
        >
            {label}
        </a>
    );
}

function GameCard({ game, plays }: { game: Game; plays?: number }) {
    const { t } = useLanguage();
    const cover = gameCover(game);
    const playable = game.links.some((l) => l.platform === "web");
    const linkLabel = (link: GameLink) =>
        link.platform === "web" ? t.projects.play
            : link.platform === "steam" ? t.projects.steam
                : link.platform === "android" ? t.projects.android
                    : link.platform === "presskit" ? t.projects.presskit
                        : link.platform;

    return (
        <article className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] hover:border-primary/50 transition-colors">
            {/* Cover */}
            <div className="relative aspect-[460/215] overflow-hidden bg-black/40">
                {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={cover}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                ) : (
                    <div className={`absolute inset-0 bg-gradient-to-br ${game.thumbnailGradient} flex items-center justify-center p-6`}>
                        <span className="font-heading font-bold text-2xl text-white/90 text-center">{game.title}</span>
                    </div>
                )}
                {playable && (
                    <span className="absolute top-3 left-3 rounded-full bg-[#ff6a45] px-2.5 py-1 text-xs font-bold text-[#1b0700]">
                        {t.home.playable}
                    </span>
                )}
                {playable && plays != null && plays > 0 && (
                    <span className="absolute top-3 right-3 rounded-full bg-black/65 backdrop-blur px-2.5 py-1 text-xs font-mono text-white/90 border border-white/15">
                        {plays.toLocaleString()} {t.projects.plays}
                    </span>
                )}
            </div>

            {/* Body */}
            <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
                <div>
                    <h2 className="font-heading font-bold text-2xl text-white">{game.title}</h2>
                    <p className="mt-1 text-sm font-bold text-primary">{game.role}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {game.tags.map((tag) => (
                        <span key={tag} className="rounded px-2 py-0.5 text-xs bg-white/5 border border-white/10 text-white/75">
                            {tag}
                        </span>
                    ))}
                </div>

                {game.description && (
                    <p className="text-white/85 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                        {game.description}
                    </p>
                )}

                {game.details && game.details.length > 0 && (
                    <div>
                        <p className="text-sm font-bold text-white/60 mb-1.5">{t.projects.contribution_label}</p>
                        <ul className="flex flex-col gap-1.5 border-l-2 border-primary/40 pl-4">
                            {game.details.map((detail, idx) => (
                                <li key={idx} className="text-white/85 text-sm leading-relaxed">
                                    {detail}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {game.links.length > 0 && (
                    <div className="mt-auto pt-3 flex flex-wrap gap-2.5">
                        {game.links.map((link, i) => (
                            <LinkButton
                                key={i}
                                link={link}
                                label={linkLabel(link)}
                                onPlay={() => recordPlay(game.id)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </article>
    );
}

export default function GamesPage() {
    const { t } = useLanguage();
    const [activeCategory, setActiveCategory] = useState<GameCategory>("developing");

    const prototypeIds = t.projects.games_list.filter((g) => g.category === "prototype").map((g) => g.id);
    const playCounts = usePlayCounts(prototypeIds);
    const filteredGames = t.projects.games_list.filter((game) => game.category === activeCategory);

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <SiteNav />

            <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 flex-1">
                <header className="pt-8 sm:pt-12 pb-8">
                    <h1 className="font-heading font-black text-white text-4xl sm:text-5xl">{t.projects.title}</h1>
                    <p className="mt-3 text-white/75 text-base sm:text-lg max-w-2xl">{t.projects.description}</p>
                </header>

                {/* Category tabs */}
                <nav aria-label="Project categories" className="mb-8 flex flex-wrap gap-2">
                    {CATEGORY_ORDER.map((category) => {
                        const count = t.projects.games_list.filter((g) => g.category === category).length;
                        const isActive = activeCategory === category;
                        return (
                            <button
                                key={category}
                                type="button"
                                onClick={() => setActiveCategory(category)}
                                aria-pressed={isActive}
                                className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${isActive
                                    ? "bg-primary text-black"
                                    : "border border-white/15 text-white/75 hover:text-white hover:border-white/40"
                                    }`}
                            >
                                {t.projects.categories[category]}
                                <span className={isActive ? "text-black/60" : "text-white/50"}>{count}</span>
                            </button>
                        );
                    })}
                </nav>

                {filteredGames.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 p-12 text-center text-white/65 text-sm">
                        {t.projects.empty_category}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                        {filteredGames.map((game) => (
                            <GameCard key={game.id} game={game} plays={playCounts[game.id]} />
                        ))}
                    </div>
                )}
            </main>

            <SiteFooter />
        </div>
    );
}
