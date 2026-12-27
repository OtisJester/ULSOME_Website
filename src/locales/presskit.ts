import type { Locale } from "@/locales/dictionary";

// Press kit data. The studio kit is /presskit/;
// each game gets its own page at /presskit/<id>/, built from the entry here.
// Empty strings and empty lists are hidden on the page, so fill a field in
// only when it is ready to be public.

/** One fact in the factsheet: a label and a value, with an optional link. */
export interface PressFact {
    label: string;
    value: string;
    href?: string;
}

/** A downloadable file: one asset, offered in one or more formats. */
export interface PressAsset {
    label: string;
    /** Preview image shown on the page (usually the PNG). */
    preview: string;
    /** Background behind the preview: logos are dark, so they sit on light. */
    previewBg?: "light" | "dark";
    /** Optional second preview on the site's dark background (white logo). */
    previewDark?: string;
    files: { format: string; href: string }[];
}

export interface PressVideo {
    title: string;
    /** YouTube embed URL (https://www.youtube-nocookie.com/embed/<id>). */
    embed: string;
    /** Optional source file (MP4) for press to download. */
    download?: string;
    /** e.g. "44 s · 1920×1080 MP4". */
    note?: string;
}

/** Press kit for one game. Add one per title once it has public material. */
export interface PressGame {
    /** URL slug: the kit is served at /presskit/<id>/. Use the dictionary.ts id. */
    id: string;
    /**
     * A hand-made press kit page that replaces the shared template, e.g. a
     * folder src/app/presskit/<id>/ of its own. The About card links there,
     * and only title, tagline and cover are needed here.
     */
    page?: string;
    title: string;
    tagline: string;
    /** Key art or capsule image, 16:9 or 460:215. */
    cover?: string;
    facts: PressFact[];
    description: string;
    features: string[];
    videos: PressVideo[];
    screenshots: string[];
    /** Size and format, e.g. "1920×1080 PNG". */
    screenshotsNote?: string;
    /** Zip of all screenshots. */
    screenshotsZip?: string;
    /** Game logos and icons; each may offer several formats. */
    logos?: PressAsset[];
    logosZip?: string;
    /** Press contact; the studio contact is used when empty. */
    contact?: PressFact[];
    /** Optional zip with everything (screenshots, key art, logo). */
    downloadAll?: string;
    /** Awards, festival selections. */
    awards: string[];
    /** Press quotes: what someone said and where. */
    quotes: { text: string; source: string; href?: string }[];
}

interface StudioPress {
    facts: PressFact[];
    description: string;
    logos: PressAsset[];
    contact: PressFact[];
    games: PressGame[];
}

// Same files in every language: dark logo for light backgrounds, white logo
// for dark ones (built by scripts/build-logo-variants.py).
const logoAsset = (label: string, name: string, white: string): PressAsset => ({
    label,
    preview: `/images/ulsome-logo-${name}-mono.png`,
    previewBg: "light",
    previewDark: `/images/ulsome-logo-${name}-white.png`,
    files: [
        { format: "SVG", href: `/images/ulsome-logo-${name}-mono.svg` },
        { format: "PNG", href: `/images/ulsome-logo-${name}-mono.png` },
        { format: `${white} SVG`, href: `/images/ulsome-logo-${name}-white.svg` },
        { format: `${white} PNG`, href: `/images/ulsome-logo-${name}-white.png` },
    ],
});

const logos = (labels: [string, string, string], white: string): PressAsset[] => [
    logoAsset(labels[0], "full", white),
    logoAsset(labels[1], "icon", white),
    logoAsset(labels[2], "text", white),
];

/** Every ULSOME logo in both colours. */
export const STUDIO_LOGOS_ZIP = "/images/ulsome-logos.zip";

// Game press kits, one list per language with the same ids in the same order.
// Copy SAMPLE_GAME below as a starting point.
const formaSetback = (locale: "en" | "zh_TW") => ({
    id: "forma-setback",
    page: "/presskit/forma-setback/",
    cover: `/presskit/forma-setback/keyart/thumb/forma_setback_header_920x430_${locale}.jpg`,
    facts: [],
    description: "",
    features: [],
    videos: [],
    screenshots: [],
    awards: [],
    quotes: [],
});

const games: Record<Locale, PressGame[]> = {
    en: [
        { ...formaSetback("en"), title: "Forma Setback", tagline: "Sketch your past. Solve your present." },
    ],
    zh: [
        { ...formaSetback("zh_TW"), title: "逆時筆記", tagline: "刻劃過往，破解當下。" },
    ],
};

export const studioPress: Record<Locale, StudioPress> = {
    en: {
        facts: [
            { label: "Studio", value: "ULSOME" },
            { label: "Founder", value: "Otis Chang" },
            { label: "Based in", value: "Taiwan" },
            { label: "Founded", value: "2024" },
            { label: "Website", value: "ulsome.com", href: "https://ulsome.com" },
        ],
        description:
            "ULSOME is the indie studio of game designer Otis Chang. Otis worked on level and puzzle design for OPUS: Echo of Starsong and ARIE: Moonprayer. At ULSOME he builds games around simple rules that run deep, and releases new ideas as prototypes anyone can play in the browser.",
        logos: logos(["Full logo", "Badge", "Wordmark"], "White"),
        contact: [
            { label: "Press & business", value: "otis@ulsome.com", href: "mailto:otis@ulsome.com" },
            { label: "GitHub", value: "OtisJester", href: "https://github.com/OtisJester" },
        ],
        games: games.en,
    },
    zh: {
        facts: [
            { label: "工作室", value: "ULSOME" },
            { label: "創辦人", value: "Otis Chang" },
            { label: "所在地", value: "台灣" },
            { label: "成立", value: "2024" },
            { label: "網站", value: "ulsome.com", href: "https://ulsome.com" },
        ],
        description:
            "ULSOME 是遊戲設計師 Otis Chang 的獨立遊戲工作室。Otis 參與過《OPUS：龍脈常歌》《月詠》的關卡與謎題設計，在 ULSOME 專注做「規則極簡、越玩越深」的遊戲，並把新點子做成任何人都能在瀏覽器裡直接玩的原型。",
        logos: logos(["完整標誌", "徽章", "字標"], "白色"),
        contact: [
            { label: "媒體與商務", value: "otis@ulsome.com", href: "mailto:otis@ulsome.com" },
            { label: "GitHub", value: "OtisJester", href: "https://github.com/OtisJester" },
        ],
        games: games.zh,
    },
};

/**
 * Layout preview for a game press kit. Shown only in `npm run dev` while no
 * real game press kit exists, so the slot can be checked without publishing.
 */
export const SAMPLE_GAME: PressGame = {
    id: "sample",
    title: "Game Title",
    tagline: "One line that says what the game is.",
    cover: "/images/play/loopline.jpg",
    facts: [
        { label: "Developer", value: "ULSOME" },
        { label: "Release date", value: "TBA" },
        { label: "Platforms", value: "Steam (PC)" },
        { label: "Price", value: "TBA" },
        { label: "Store", value: "Steam page", href: "https://store.steampowered.com/" },
    ],
    description:
        "Two or three sentences: the premise, what the player does, and what makes it different.",
    features: [
        "Feature one: the core mechanic",
        "Feature two: what makes it deep",
        "Feature three: scope (levels, modes)",
    ],
    videos: [],
    screenshots: [
        "/images/play/loopline.jpg",
        "/images/play/outnumbered.jpg",
        "/images/play/chrono-echo.jpg",
        "/images/play/ring-toss.jpg",
    ],
    screenshotsNote: "1920×1080 PNG",
    screenshotsZip: "/sample-screenshots.zip",
    logos: [
        {
            label: "Logo",
            preview: "/images/ulsome-logo-full-mono.png",
            previewBg: "light",
            files: [{ format: "PNG", href: "/images/ulsome-logo-full-mono.png" }],
        },
    ],
    downloadAll: "/sample-presskit.zip",
    awards: ["Award or festival selection, year"],
    quotes: [{ text: "A short quote from a review.", source: "Outlet name" }],
};

/** Id of the layout preview; its page exists only in `npm run dev`. */
export const SAMPLE_ID = SAMPLE_GAME.id;

/** Where a game's press kit lives: its own hand-made page, or the template. */
export function pressGameHref(game: PressGame): string {
    return game.page ?? `/presskit/${game.id}/`;
}

/** Ids rendered by the /presskit/[id]/ template (not hand-made pages). */
export function templatedPressIds(): string[] {
    return [...games.en.filter((g) => !g.page).map((g) => g.id), SAMPLE_ID];
}

export function findPressGame(locale: Locale, id: string): PressGame | undefined {
    if (id === SAMPLE_ID) return SAMPLE_GAME;
    return games[locale].find((g) => g.id === id);
}
