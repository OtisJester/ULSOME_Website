"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import type { Game } from "@/locales/dictionary";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import { gameCover } from "@/lib/gameCover";
import { recordPlay, usePlayCounts } from "@/lib/playCounts";

// Prototypes are listed in release order in the dictionary: the newest one
// takes the large tile and the next two newest fill the side column.

function playUrl(game: Game) {
  return game.links.find((l) => l.platform === "web")?.url;
}

function steamUrl(game: Game) {
  return game.links.find((l) => l.platform === "steam")?.url;
}

function presskitUrl(game: Game) {
  return game.links.find((l) => l.platform === "presskit")?.url;
}

function SteamSpotlight({ game, badge, steamLabel, presskitLabel }: {
  game: Game;
  badge: string;
  steamLabel: string;
  presskitLabel: string;
}) {
  const cover = gameCover(game);
  const steam = steamUrl(game);
  const presskit = presskitUrl(game);

  return (
    <article className="group overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-[#0f1f1f] via-[#0c1416] to-[#0a0d10] hover:border-primary/70 transition-colors">
      <div className="grid md:grid-cols-[1.2fr_1fr] items-stretch">
        <a
          href={steam}
          target="_blank"
          rel="noopener noreferrer"
          className="relative block aspect-[460/215] md:aspect-auto md:min-h-[300px] overflow-hidden bg-black/40"
        >
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt={game.title}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          )}
          <span className="absolute top-3.5 left-3.5 rounded-full bg-primary px-3 py-1 text-xs font-bold text-black">
            {badge}
          </span>
        </a>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">{game.role}</p>
            <h2 className="mt-1.5 font-heading font-black text-2xl sm:text-3xl text-white">
              {game.title}
            </h2>
            {game.description && (
              <p className="mt-3 text-sm sm:text-base text-white/80 leading-relaxed">
                {game.description}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {game.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded px-2 py-0.5 text-xs bg-white/5 border border-white/10 text-white/75"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            {steam && (
              <a
                href={steam}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-primary text-black text-sm font-bold hover:bg-white transition-colors"
              >
                {steamLabel}
              </a>
            )}
            {presskit && (
              <Link
                href={presskit}
                className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-white/25 text-white/90 text-sm font-bold hover:border-white/60 hover:text-white transition-colors"
              >
                {presskitLabel}
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function SteamCard({ game, badge }: { game: Game; badge: string }) {
  const cover = gameCover(game);
  const steam = steamUrl(game);

  return (
    <a
      href={steam}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] hover:border-primary/60 transition-colors"
    >
      <div className="relative aspect-[460/215] overflow-hidden bg-black/40">
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt={game.title}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        )}
        <span className="absolute top-2.5 left-2.5 rounded-full bg-black/75 backdrop-blur-sm border border-white/15 px-2.5 py-0.5 text-[11px] font-bold text-white/90">
          {badge}
        </span>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-heading font-bold text-lg text-white group-hover:text-primary transition-colors">
          {game.title}
        </h3>
        <p className="mt-1 text-xs text-white/65">{game.role}</p>
      </div>
    </a>
  );
}

function PlayTile({
  game,
  badge,
  plays,
  playsLabel,
}: {
  game: Game;
  badge: string;
  plays?: number;
  playsLabel: string;
}) {
  const cover = gameCover(game);
  return (
    <a
      href={playUrl(game)}
      onClick={() => recordPlay(game.id)}
      className="group relative block h-52 overflow-hidden rounded-xl bg-white/5 border border-white/10 hover:border-primary/60 transition-colors"
    >
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cover}
          alt=""
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
      <span className="absolute top-3 left-3 rounded-full bg-[#ff6a45] px-2.5 py-1 text-xs font-bold text-[#1b0700]">
        {badge}
      </span>
      {plays != null && plays > 0 && (
        <span className="absolute top-3 right-3 rounded-full bg-black/65 backdrop-blur px-2.5 py-1 text-xs font-mono text-white/90 border border-white/15">
          {plays.toLocaleString()} {playsLabel}
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 p-4">
        <h3 className="font-heading font-bold text-lg text-white">{game.title}</h3>
        <p className="mt-1 text-white/80 text-xs line-clamp-1">{game.description}</p>
      </div>
    </a>
  );
}

const HOME_HIDDEN_STEAM_IDS = new Set(["opus-echo", "rocket-prologue"]);

export default function Home() {
  const { t } = useLanguage();
  const games = t.projects.games_list;

  const steamGames = games
    .filter((g) => Boolean(steamUrl(g)) && !HOME_HIDDEN_STEAM_IDS.has(g.id))
    .slice(0, 3);
  const flagship = steamGames[0];
  const otherSteamGames = steamGames.slice(1);
  const prototypes = games.filter((g) => g.category === "prototype").reverse().slice(0, 3);
  const playCounts = usePlayCounts(prototypes.map((g) => g.id));

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary selection:text-black">
      <SiteNav />

      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 flex-1">
        {/* Hero */}
        <section className="grid md:grid-cols-[1.1fr_1fr] gap-6 md:gap-12 items-end pt-8 sm:pt-14 pb-10 sm:pb-12">
          <h1 className="font-heading font-black text-white text-4xl sm:text-5xl lg:text-6xl leading-[1.1] whitespace-pre-line">
            {t.home.headline}
          </h1>
          <div>
            <p className="text-white/75 text-base sm:text-lg leading-relaxed">{t.home.intro}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {flagship && steamUrl(flagship) && (
                <a
                  href={steamUrl(flagship)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3 rounded-lg bg-primary text-black font-bold hover:bg-white transition-colors"
                >
                  {t.home.cta_steam}
                </a>
              )}
              <Link
                href="/games/"
                className="px-5 py-3 rounded-lg border border-white/25 text-white/90 font-bold hover:border-white/60 hover:text-white transition-colors"
              >
                {t.home.cta_projects}
              </Link>
            </div>
          </div>
        </section>

        {/* Steam Games */}
        <section aria-label={t.home.steam_section} className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-heading font-bold text-sm uppercase tracking-widest text-primary">
              {t.home.steam_section}
            </h2>
            <Link href="/games/" className="text-sm text-white/65 hover:text-primary transition-colors">
              {t.home.view_all}
            </Link>
          </div>

          {flagship && (
            <SteamSpotlight
              game={flagship}
              badge={t.home.in_dev}
              steamLabel={t.projects.steam}
              presskitLabel={t.projects.presskit}
            />
          )}

          {otherSteamGames.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {otherSteamGames.map((game) => (
                <SteamCard
                  key={game.id}
                  game={game}
                  badge={game.category === "developing" ? t.home.in_dev : t.home.shipped}
                />
              ))}
            </div>
          )}
        </section>

        {/* Playable prototypes */}
        {prototypes.length > 0 && (
          <section aria-label={t.home.prototypes_section} className="mt-12 pt-8 border-t border-white/10">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-heading font-bold text-sm uppercase tracking-widest text-white/70">
                {t.home.prototypes_section}
              </h2>
              <Link href="/games/" className="text-sm text-white/65 hover:text-primary transition-colors">
                {t.home.view_all}
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {prototypes.map((game) => (
                <PlayTile
                  key={game.id}
                  game={game}
                  badge={t.home.playable}
                  plays={playCounts[game.id]}
                  playsLabel={t.projects.plays}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
