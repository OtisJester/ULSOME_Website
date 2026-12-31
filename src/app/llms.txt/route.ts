import { dictionary } from "@/locales/dictionary";
import { studioPress, pressGameHref } from "@/locales/presskit";
import { getAllPostsMeta } from "@/lib/blog";
import { SITE_URL } from "@/lib/jsonLd";

export const dynamic = "force-static";

function toAbs(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${SITE_URL}${url.startsWith("/") ? url : `/${url}`}`;
}

export function GET() {
  const gamesEn = dictionary.en.projects.games_list;
  const gamesZh = new Map(dictionary.zh.projects.games_list.map((g) => [g.id, g]));
  const posts = getAllPostsMeta({ includeUnpublished: false });

  const developing = gamesEn.filter((g) => g.category === "developing");
  const prototypes = gamesEn.filter((g) => g.category === "prototype");
  const past = gamesEn.filter((g) => g.category === "past");

  const formatGame = (g: (typeof gamesEn)[number]) => {
    const zh = gamesZh.get(g.id);
    const title = zh && zh.title !== g.title ? `${g.title} (${zh.title})` : g.title;
    const links = g.links.map((l) => `${l.platform}: ${toAbs(l.url)}`).join(" | ");
    const desc = g.description ? ` — ${g.description}` : ` — Role: ${g.role}`;
    return `- **${title}** [${g.tags.join(", ")}]${desc}${links ? ` (${links})` : ""}`;
  };

  const lines: string[] = [
    "# ULSOME",
    "",
    "> ULSOME is an independent game studio founded by game designer & systems architect Otis Chang in Taiwan (est. 2024). ULSOME crafts sharp, minimalist games with simple rules and deep systems, alongside browser-playable design prototypes.",
    "",
    "## Core Pages",
    `- [Home](${SITE_URL}/): Studio overview, featured Steam titles, and browser-playable prototypes.`,
    `- [Work / Games](${SITE_URL}/games/): Complete catalog of games in development, playable web prototypes, and past commercial credits.`,
    `- [Devlog](${SITE_URL}/blog/): Design notes, prototype breakdowns, and indie development logs (Traditional Chinese & English).`,
    `- [About](${SITE_URL}/about/): Otis Chang bio, design philosophy, past experience, and contact info.`,
    `- [Press Kit](${SITE_URL}/presskit/): Studio factsheet, downloadable logos (SVG/PNG), and per-game press kits.`,
    `- [RSS Feed](${SITE_URL}/rss.xml): Devlog RSS feed.`,
    "",
    "## Games in Development",
    ...developing.map(formatGame),
    "",
    "## Browser-Playable Prototypes",
    ...prototypes.map(formatGame),
    "",
    "## Past Commercial Credits (Otis Chang)",
    ...past.map(formatGame),
    "",
    "## Game Press Kits",
    ...studioPress.en.games.map(
      (g) => `- [${g.title} Press Kit](${toAbs(pressGameHref(g))}): ${g.tagline}`
    ),
    "",
    "## Devlog Articles",
    ...posts.map(
      (p) =>
        `- [${p.title}](${SITE_URL}/blog/${p.slug}/) (${p.date}, ${p.lang})${p.summary ? `: ${p.summary}` : ""}`
    ),
    "",
    "## Contact & Official Links",
    `- Website: ${SITE_URL}/`,
    "- Press & Business Email: otis@ulsome.com",
    "- GitHub: https://github.com/OtisJester",
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
