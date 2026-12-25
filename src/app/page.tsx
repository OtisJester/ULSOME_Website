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

function PlayTile({
  game,
  badge,
  plays,
  playsLabel,
  large = false,
}: {
  game: Game;
  badge: string;
  plays?: number;
  playsLabel: string;
  large?: boolean;
}) {
  const cover = gameCover(game);
  return (
    <a
      href={playUrl(game)}
      onClick={() => recordPlay(game.id)}
      className={`group relative block overflow-hidden rounded-xl bg-white/5 border border-white/10 hover:border-primary/60 transition-colors ${large ? "h-72 md:h-full" : "h-56 md:h-full"}`}
    >
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cover}
          alt=""
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      <span className="absolute top-3 left-3 rounded-full bg-[#ff6a45] px-2.5 py-1 text-xs font-bold text-[#1b0700]">
        {badge}
      </span>
      {plays != null && plays > 0 && (
        <span className="absolute top-3 right-3 rounded-full bg-black/65 backdrop-blur px-2.5 py-1 text-xs font-mono text-white/90 border border-white/15">
          {plays.toLocaleString()} {playsLabel}
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
        <h3 className={`font-heading font-bold text-white ${large ? "text-2xl sm:text-3xl" : "text-xl"}`}>{game.title}</h3>
        <p className={`mt-1 text-white/80 ${large ? "text-sm sm:text-base max-w-xl line-clamp-2" : "text-sm line-clamp-1"}`}>
          {game.description}
        </p>
      </div>
    </a>
  );
}

export default function Home() {
  const { t } = useLanguage();
  const games = t.projects.games_list;

  const prototypes = games.filter((g) => g.category === "prototype").reverse();
  const featured = prototypes[0];
  const others = prototypes.slice(1, 3);
  const developing = games.filter((g) => g.category === "developing");
  const shipped = games.filter((g) => g.category === "past");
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
              {featured && (
                <a
                  href={playUrl(featured)}
                  onClick={() => recordPlay(featured.id)}
                  className="px-5 py-3 rounded-lg bg-primary text-black font-bold hover:bg-white transition-colors"
                >
                  {t.home.cta_play}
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

        {/* Playable prototypes */}
        <section className="grid grid-cols-1 md:grid-cols-3 md:grid-rows-[240px_240px] gap-4">
          {featured && (
            <div className="md:col-span-2 md:row-span-2">
              <PlayTile
                game={featured}
                badge={t.home.playable}
                plays={playCounts[featured.id]}
                playsLabel={t.projects.plays}
                large
              />
            </div>
          )}
          {others.map((game) => (
            <PlayTile
              key={game.id}
              game={game}
              badge={t.home.playable}
              plays={playCounts[game.id]}
              playsLabel={t.projects.plays}
            />
          ))}
        </section>

        {/* In development */}
        {developing.map((game) => {
          const cover = gameCover(game);
          const steam = game.links.find((l) => l.platform === "steam");
          return (
            <a
              key={game.id}
              href={steam?.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-4 flex flex-col sm:flex-row items-stretch overflow-hidden rounded-xl border border-white/10 bg-[#0f1a1a] hover:border-primary/60 transition-colors"
            >
              <div className="flex-1 p-5 sm:p-6 flex flex-col justify-center">
                <span className="text-sm font-bold text-primary">{t.home.in_dev}</span>
                <h3 className="mt-1 font-heading font-bold text-2xl text-white">{game.title}</h3>
                <p className="mt-1 text-sm text-white/70">{game.role} · {game.tags.join(" · ")}</p>
              </div>
              {cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover} alt="" className="w-full sm:w-[340px] aspect-[460/215] object-cover" />
              )}
            </a>
          );
        })}

        {/* Shipped work */}
        <section className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-baseline gap-x-6 gap-y-2 text-sm">
          <span className="text-white/60">{t.home.shipped}</span>
          {shipped.map((game) => (
            <Link key={game.id} href="/games/" className="font-bold text-white/90 hover:text-primary transition-colors">
              {game.title}
            </Link>
          ))}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
