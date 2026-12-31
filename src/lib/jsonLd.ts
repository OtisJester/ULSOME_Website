import { dictionary, type Game } from "@/locales/dictionary";
import { OG_IMAGE } from "@/lib/ogImage";
import type { BlogPostMeta } from "@/lib/blog";

export const SITE_URL = "https://ulsome.com";

const ORG_ID = `${SITE_URL}/#organization`;
const PERSON_ID = `${SITE_URL}/#person`;
const WEBSITE_ID = `${SITE_URL}/#website`;

/** Serialize JSON-LD safely for embedding inside a <script> tag. */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
}

export function siteGraphJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: "ULSOME",
        url: `${SITE_URL}/`,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/images/ulsome-logo-full-mono.png`,
        },
        image: absoluteUrl(OG_IMAGE.url),
        description:
          "Indie game studio founded by Otis Chang in Taiwan, focused on elegant rules, deep systems, and playable browser prototypes.",
        foundingDate: "2024",
        founder: { "@id": PERSON_ID },
        email: "mailto:otis@ulsome.com",
        location: {
          "@type": "Place",
          name: "Taiwan",
        },
        sameAs: ["https://github.com/OtisJester"],
      },
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name: "Otis Chang",
        jobTitle: "Game Designer & Systems Architect",
        url: `${SITE_URL}/about/`,
        email: "mailto:otis@ulsome.com",
        worksFor: { "@id": ORG_ID },
        sameAs: ["https://github.com/OtisJester"],
        knowsAbout: [
          "Game Design",
          "Level Design",
          "Puzzle Design",
          "Systems Architecture",
          "Indie Game Development",
          "Godot",
        ],
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: `${SITE_URL}/`,
        name: "ULSOME",
        description:
          "ULSOME — indie game development by Otis Chang, focused on elegant rules and deep reflection.",
        publisher: { "@id": ORG_ID },
        inLanguage: ["zh-Hant", "en"],
      },
    ],
  };
}

function gameToSchema(game: Game): Record<string, unknown> {
  const zhGame = dictionary.zh.projects.games_list.find((g) => g.id === game.id);
  const steamLink = game.links.find((l) => l.platform === "steam")?.url;
  const webLink = game.links.find((l) => l.platform === "web")?.url;
  const pressLink = game.links.find((l) => l.platform === "presskit")?.url;
  const androidLink = game.links.find((l) => l.platform === "android")?.url;

  const platforms: string[] = [];
  if (steamLink) platforms.push("PC (Steam)");
  if (webLink) platforms.push("Web Browser");
  if (androidLink) platforms.push("Android");

  const primaryUrl = pressLink
    ? absoluteUrl(pressLink)
    : webLink
      ? absoluteUrl(webLink)
      : steamLink || androidLink || `${SITE_URL}/games/`;

  const isStudioOriginal =
    game.category === "prototype" || game.id === "forma-setback";

  return {
    "@type": "VideoGame",
    name: game.title,
    ...(zhGame && zhGame.title !== game.title
      ? { alternateName: zhGame.title }
      : {}),
    ...(game.description ? { description: game.description } : {}),
    genre: game.tags,
    ...(platforms.length > 0 ? { gamePlatform: platforms } : {}),
    url: primaryUrl,
    ...(steamLink && steamLink !== primaryUrl ? { sameAs: [steamLink] } : {}),
    ...(game.cover ? { image: absoluteUrl(game.cover) } : {}),
    ...(isStudioOriginal
      ? {
          author: { "@id": ORG_ID },
          publisher: { "@id": ORG_ID },
        }
      : {
          contributor: { "@id": PERSON_ID },
        }),
  };
}

export function gamesCollectionJsonLd(): Record<string, unknown> {
  const games = dictionary.en.projects.games_list;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Projects | ULSOME",
    url: `${SITE_URL}/games/`,
    description: dictionary.en.projects.description,
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: games.map((game, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: gameToSchema(game),
      })),
    },
  };
}

export function formaSetbackJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: "Forma Setback",
    alternateName: "逆時筆記",
    description:
      "A 2D time-rewind puzzle platformer drawn in an engineering notebook. Cooperate with your past, present, and future selves within 10 seconds.",
    genre: ["Puzzle Platformer", "Time Loop", "Indie"],
    gamePlatform: "PC (Steam)",
    applicationCategory: "Game",
    url: `${SITE_URL}/presskit/forma-setback/`,
    sameAs: ["https://store.steampowered.com/app/3393020/"],
    image: `${SITE_URL}/presskit/forma-setback/keyart/thumb/forma_setback_keyart_1232x706_en.jpg`,
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    creator: { "@id": PERSON_ID },
  };
}

export function blogPostJsonLd(post: BlogPostMeta): Record<string, unknown> {
  const url = `${SITE_URL}/blog/${post.slug}/`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary || post.title,
    ...(post.date
      ? {
          datePublished: `${post.date}T00:00:00+08:00`,
          dateModified: `${post.date}T00:00:00+08:00`,
        }
      : {}),
    inLanguage: post.lang === "en" ? "en" : "zh-Hant",
    ...(post.tags.length > 0 ? { keywords: post.tags.join(", ") } : {}),
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    image: absoluteUrl(OG_IMAGE.url),
    author: { "@id": PERSON_ID },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": WEBSITE_ID },
  };
}
