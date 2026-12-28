"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import MediaLightbox, { type LightboxItem } from "@/components/press/MediaLightbox";

// Files come from scripts/build_presskit_forma_setback.py (copied out of the game repo).
const BASE = "/presskit/forma-setback";
const STEAM_URL = "https://store.steampowered.com/app/3393020/";
const DISCORD_URL = "https://discord.gg/7yeDXAWgK9";
// Leave empty to hide the email line; press is then pointed to Discord and Steam.
const PRESS_EMAIL = "otis@ulsome.com";

type MediaLang = "en" | "zh_TW";

const GAMEPLAY_SHOTS = [
    {
        id: "01_rewind_stepping_stone_L27",
        en: "Rewind mid-air: two echoes unlock the path across spikes",
        zh: "空中回溯：兩個過去分身合作踩板開門、跨越尖刺",
    },
    {
        id: "02_time_flip_crumble_L109",
        en: "Time Flip (C): flip time and stand on your past self to climb higher",
        zh: "時間折返（C）：反轉時間，踩著剛才的自己躍上高台",
    },
    {
        id: "03_time_flip_double_L22",
        en: "Multi-charge Time Flip (C×2): forward and backward selves hold both plates",
        zh: "多段時間折返（C×2）：順逆兩段自己同時壓住雙板開門",
    },
    {
        id: "04_laser_shield_L26",
        en: "A frozen echo shields you from red-ink lasers while another holds the plate",
        zh: "定格分身擋下紅筆雷射，另一個分身在下層守住壓板",
    },
    {
        id: "05_gravity_time_flip_L262",
        en: "Four-way gravity walls × Time Flip (C): three orientations working together",
        zh: "四向重力牆 × 時間折返（C）：三個重力方向的分身協同解謎",
    },
    {
        id: "06_reverse_elevator_L67",
        en: "Reverse Round (Q): jump down a shaft and ride your reversed self straight up",
        zh: "逆時輪（Q）：跳進深井，搭著倒飛的自己一路升上崖頂",
    },
    {
        id: "07_finale_convergence_L115",
        en: "Hardcore Challenge & Finale: three-self laser relay across opposing timelines",
        zh: "高難度挑戰與終章：三名自己接力守板、穿越雷射防線",
    },
];

const GIFS = [
    {
        id: "01_rewind_freeze",
        en: "Freeze your past self mid-air as a stepping stone",
        zh: "回溯瞬間原地定格，化為空中踏腳石",
    },
    {
        id: "02_multi_mechanics",
        en: "Coordinate echoes, lasers and switches across timelines",
        zh: "編排分身擋雷射、踩開關，串聯跨時空機關",
    },
    {
        id: "03_reverse_round_q",
        en: "Reverse Round (Q): turn a fall into a rising elevator",
        zh: "逆時輪（Q）：把下墜變成升空的電梯",
    },
    {
        id: "04_time_flip_c",
        en: "Time Flip (C): flip time mid-run and climb your reversed self",
        zh: "時間折返（C）：關鍵瞬間掉頭，踩著自己登高",
    },
];

const KEYART = [
    {
        file: "forma_setback_keyart_1232x706",
        size: "1232×706",
        aspect: 1232 / 706,
        en: "Key Art — Horizontal (1232×706)",
        zh: "主視覺 — 橫式（1232×706）",
    },
    {
        file: "forma_setback_vertical_748x896",
        size: "748×896",
        aspect: 748 / 896,
        en: "Key Art — Vertical (748×896)",
        zh: "主視覺 — 直式（748×896）",
    },
];

const content = {
    en: {
        back: "← All press kits",
        kicker: "Press Kit",
        title: "Forma Setback",
        altTitle: "逆時筆記",
        tagline: "Sketch your past. Solve your present.",
        downloadKit: "Download Full Press Kit (.zip)",
        downloadKitNote: "Includes v11 key art, v4 screenshots, v4 GIFs & fact sheets (~20 MB). Trailers downloaded below.",
        steamBtn: "Steam Page ↗",
        nav: ["Fact Sheet", "Description", "Features", "Trailer", "Screenshots", "Key Art", "Credits", "Contact"],
        factsTitle: "Fact Sheet",
        copyFact: "Copy Fact Sheet",
        copiedFact: "Copied!",
        facts: [
            ["Developer", "ULSOME"],
            ["Publisher", "Self-published"],
            ["Release", "Full Release — TBA (not Early Access)"],
            ["Scope", "11 chapters, 120 handcrafted puzzles"],
            ["Demo", "Free Steam demo · 7 chapters, 38 puzzles"],
            ["Platforms", "Windows 10/11 (64-bit, Steam)"],
            ["Price", "US$ 6.99 (regional pricing applies)"],
            ["Genre", "Puzzle platformer · time manipulation"],
            ["Languages", "English, Traditional Chinese, Simplified Chinese (UI & text); Japanese & Korean planned"],
            ["Controls", "Keyboard, full controller support (Xbox / PlayStation)"],
            ["Players", "Single-player"],
            ["Engine", "Godot"],
        ] as [string, string][],
        linksTitle: "Links",
        steam: "Steam page",
        website: "Developer website",
        descTitle: "Description",
        desc: [
            "Forma Setback is a 2D time-rewind puzzle platformer drawn on the graph paper of a living engineering notebook. Every loop lasts just 10 seconds. When one of you isn't enough, rewind — and the past you replays every move as a colored-ink echo, working alongside you.",
            "Echoes freeze in place the instant you rewind, even mid-jump, becoming stepping stones, laser shields and moving ferries. Four-way gravity walls give each body its own floor, Reverse Rounds (Q) send your past walking backward through time, and multi-charge Time Flip (C) lets you flip the flow of time mid-run — even combining E + Q + C in hybrid puzzles. Every page is a compact puzzle built around a single “Aha!” twist — no twitch reflexes, instant retries, no filler.",
        ],
        demoBoxTitle: "Free Demo on Steam (Updated Dec 2026)",
        demoBoxBody: "7 chapters and 38 handcrafted puzzles: 6 main chapters (31 puzzles, featuring dedicated Ch. 2 Time Flip and a Reverse Time Preview) plus 7 unlockable Hardcore Challenges. Full game features 11 chapters and 120 puzzles.",
        historyTitle: "About the project",
        history:
            "Forma Setback is a solo indie project by Otis Chang. It grew out of Chrono Echo, a small browser prototype about cooperating with your own recorded past, and was rebuilt as a full puzzle game with a hand-drawn notebook look, where every rule is written on the page in ink colors: black for terrain, red for danger, highlighter yellow for goals and switches, green for gravity.",
        featuresTitle: "Features",
        features: [
            ["Freeze mid-air", "Rewind at any moment. Your past self freezes where it stood — even at the top of a jump — and becomes a stepping stone or moving ferry."],
            ["Echoes as laser shields", "Red-ink lasers can't pass through solid echoes. Put a past self in the line of fire so the present you can run through."],
            ["Four-way gravity walls", "Highlighter-green walls change gravity only for the body that touches them. One of you runs on the floor while another holds a switch on the ceiling."],
            ["Reverse Rounds (Q)", "Jump down a shaft in reverse time, and when the next round runs forward, your past self flies backward to the top like an elevator."],
            ["Time Flip (C) & hybrid modes", "Multi-charge Time Flip lets you reverse the direction of time on the fly — pull collapsed bridges back together, climb your own reversed trail, or combine E + Q + C across timelines."],
            ["Readable & accessible", "Rules live on the page in ink colors with instant retries. Full rebinding, auto-switching keyboard / Xbox / PlayStation prompts, Large Text mode and a line-wobble toggle."],
        ] as [string, string][],
        trailerTitle: "Trailer",
        trailerNote: "52-second gameplay trailer (v4), 1920×1080 MP4.",
        downloadVideo: "Download MP4",
        altVideoLabel: "Also download",
        gifsTitle: "Gameplay GIFs",
        gifsNote: "600×338 looping GIFs (v4). Click any GIF to enlarge.",
        shotsTitle: "Screenshots",
        shotsNote: "1920×1080 PNG (v4). The 7 gameplay shots are clean and UI-text-free; the language toggle switches the Title Screen and ZIP download.",
        mediaLang: { en: "English", zh_TW: "繁體中文" } as Record<MediaLang, string>,
        titleShotCaption: {
            en: "Title screen (English)",
            zh_TW: "Title screen (Traditional Chinese)",
        } as Record<MediaLang, string>,
        keyartTitle: "Key Art",
        keyartNote: "v11 key art PNGs featuring the updated back-thickened character outlines. Both English and Traditional Chinese versions are included in the download.",
        downloadAll: "Download all",
        creditsTitle: "Credits",
        credits: [["Otis Chang (OtisJester)", "Design, programming, art, audio"]] as [string, string][],
        contactTitle: "Contact",
        contactBody: "For press inquiries, review keys and interviews:",
        email: "Email",
        discord: "Discord",
        usage: "You may use these assets in coverage of Forma Setback. Videos and screenshots may be used in reviews, previews and streams, including monetized ones.",
        lightbox: {
            close: "Close",
            prev: "Previous image",
            next: "Next image",
            download: "Download original",
        },
    },
    zh: {
        back: "← 所有媒體資料",
        kicker: "媒體資料",
        title: "逆時筆記",
        altTitle: "Forma Setback",
        tagline: "刻劃過往，破解當下。",
        downloadKit: "下載完整媒體資料包（.zip）",
        downloadKitNote: "內含 v11 主視覺、v4 截圖、v4 GIF 與中英文資料表（約 20 MB）；預告片請於下方單獨下載。",
        steamBtn: "Steam 頁面 ↗",
        nav: ["基本資料", "遊戲介紹", "特色", "預告片", "截圖", "主視覺", "製作", "聯絡"],
        factsTitle: "基本資料",
        copyFact: "複製基本資料",
        copiedFact: "已複製！",
        facts: [
            ["開發者", "ULSOME"],
            ["發行", "獨立自發行"],
            ["發售型態", "正式版發行（發售日未定，不採用搶先體驗）"],
            ["內容規模", "正式版 11 章 120 關手工謎題"],
            ["試玩版", "Steam 免費試玩版・7 章 38 關"],
            ["平台", "Windows 10/11（64-bit，Steam）"],
            ["預定售價", "US$ 6.99（依 Steam 區域建議價換算）"],
            ["類型", "解謎平台・時間操控"],
            ["語言", "繁體中文、簡體中文、英文（介面與文字）；日文、韓文規劃追加"],
            ["操作", "鍵盤、完整手把支援（Xbox／PlayStation）"],
            ["人數", "單人"],
            ["引擎", "Godot"],
        ] as [string, string][],
        linksTitle: "連結",
        steam: "Steam 頁面",
        website: "開發者網站",
        descTitle: "遊戲介紹",
        desc: [
            "《逆時筆記》（Forma Setback）是一款畫在方格工程筆記本上的 2D 時間回溯解謎平台遊戲。每一輪只有 10 秒；一個人過不去，就按下回溯——上一輪的你會化為彩色原子筆分身，照著原本的每個動作重演，和現在的你一起破關。",
            "回溯的瞬間，過去的自己會原地定格，哪怕正跳在半空，也能成為踏腳石、擋光盾牌或移動渡船。四向重力牆讓每個身體各自擁有自己的地面，逆時輪（Q）讓過去的你倒著走回時間裡，次數制的「時間折返」（C）更讓你在關鍵瞬間直接反轉時間方向，並可與 E、Q 混搭出多線時間謎題。每一頁都是圍繞一個「恍然大悟」的精巧謎題：不考手速、一鍵重試、零灌水。",
        ],
        demoBoxTitle: "Steam 免費試玩版（2026 年 12 月改版）",
        demoBoxBody: "收錄 7 大篇章、38 頁手工謎題：主線 6 章 31 關（獨立第 2 章「時間折返」與「逆時體驗」）＋ 通關後解鎖的 7 關高難度挑戰。正式版收錄 11 章 120 關。",
        historyTitle: "關於這個專案",
        history:
            "《逆時筆記》是 Otis Chang 獨立開發的作品，前身是一個與「自己錄下的過去」合作的網頁原型 Chrono Echo，之後重新打造成完整的解謎遊戲，採用手繪筆記本風格，所有規則都用墨水顏色寫在紙面上：黑筆是地形、紅筆是危險、螢光黃是終點與開關、螢光綠是重力。",
        featuresTitle: "特色",
        features: [
            ["把過去定在半空", "隨時回溯，過去的自己會停在當下的位置——就算正在跳躍最高點——變成空中踏腳石或移動渡船。"],
            ["分身就是擋光盾牌", "紅筆雷射穿不過實體分身。讓上一輪的自己站上火線，掩護現在的你衝向終點。"],
            ["四向重力牆", "觸碰螢光綠牆面只改變那一個身體的重力。一個你在地板奔跑，另一個你倒吊在天花板踩住開關。"],
            ["逆時輪（Q）", "在逆向的時間裡往下跳，下一輪順著時間運行，剛才的你就會從井底倒飛回頂端，變成專屬電梯。"],
            ["時間折返（C）與混合模式", "次數制時間折返可於關鍵瞬間掉頭，讓踩塌的橋逆流重組、踩著自己登高，並可與 E、Q 混搭出多線解謎。"],
            ["一眼讀懂・無障礙支援", "規則全用墨水顏色寫在紙面上，一鍵重試；完整改鍵、自動切換鍵盤／Xbox／PlayStation 手繪圖示、大字級與關閉線條抖動。"],
        ] as [string, string][],
        trailerTitle: "預告片",
        trailerNote: "52 秒實機預告片（v4），1920×1080 MP4。",
        downloadVideo: "下載 MP4",
        altVideoLabel: "另可下載",
        gifsTitle: "實機 GIF",
        gifsNote: "600×338 循環 GIF（v4），點擊放大檢視。",
        shotsTitle: "截圖",
        shotsNote: "1920×1080 PNG（v4）。7 張實機截圖為無介面文字純淨版；語言切換僅影響第 8 張主頁截圖與 ZIP 下載包。",
        mediaLang: { en: "English", zh_TW: "繁體中文" } as Record<MediaLang, string>,
        titleShotCaption: {
            en: "主頁畫面（英文版）",
            zh_TW: "主頁畫面（繁體中文版）",
        } as Record<MediaLang, string>,
        keyartTitle: "主視覺",
        keyartNote: "v11 主視覺 PNG（同步最新角色背部加粗造型），下載檔內同時包含中英文版本。",
        downloadAll: "全部下載",
        creditsTitle: "製作",
        credits: [["Otis Chang（OtisJester）", "設計、程式、美術、音效"]] as [string, string][],
        contactTitle: "聯絡",
        contactBody: "媒體採訪、評測序號與訪談請洽：",
        email: "Email",
        discord: "Discord",
        usage: "報導《逆時筆記》時可自由使用本頁素材；影片與截圖可用於評測、試玩與直播（含營利頻道）。",
        lightbox: {
            close: "關閉",
            prev: "上一張",
            next: "下一張",
            download: "下載原圖",
        },
    },
};

const SECTION_IDS = ["facts", "description", "features", "trailer", "screenshots", "keyart", "credits", "contact"];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
    return (
        <section id={id} className="scroll-mt-6 border-t border-white/10 pt-10 pb-12">
            <h2 className="font-heading font-bold text-3xl text-white mb-6">{title}</h2>
            {children}
        </section>
    );
}

function DownloadButton({ href, label, primary = false }: { href: string; label: string; primary?: boolean }) {
    return (
        <a
            href={href}
            download
            className={
                primary
                    ? "inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-black hover:bg-white transition-colors"
                    : "inline-flex items-center gap-2 rounded-lg border border-primary/60 px-4 py-2 text-sm font-bold text-primary hover:bg-primary hover:text-black transition-colors"
            }
        >
            ↓ {label}
        </a>
    );
}

function LangToggle({
    value,
    onChange,
    labels,
}: {
    value: MediaLang;
    onChange: (lang: MediaLang) => void;
    labels: Record<MediaLang, string>;
}) {
    return (
        <div className="flex gap-2" role="group">
            {(["en", "zh_TW"] as MediaLang[]).map((l) => (
                <button
                    key={l}
                    type="button"
                    onClick={() => onChange(l)}
                    aria-pressed={value === l}
                    className={`rounded-full px-4 py-1.5 text-sm font-bold transition-colors cursor-pointer ${value === l
                        ? "bg-primary text-black"
                        : "border border-white/15 text-white/75 hover:text-white hover:border-white/40"
                        }`}
                >
                    {labels[l]}
                </button>
            ))}
        </div>
    );
}

type LightboxState = { group: "gifs" | "screenshots" | "keyart"; index: number } | null;

export default function FormaSetbackPressKit() {
    const { locale } = useLanguage();
    const c = content[locale];
    const artLang: MediaLang = locale === "zh" ? "zh_TW" : "en";

    const [pickedTrailerLang, setTrailerLang] = useState<MediaLang | null>(null);
    const [pickedShotLang, setShotLang] = useState<MediaLang | null>(null);
    const [pickedKeyartLang, setKeyartLang] = useState<MediaLang | null>(null);
    const [copied, setCopied] = useState(false);
    const [lightbox, setLightbox] = useState<LightboxState>(null);
    const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const trailerLang = pickedTrailerLang ?? artLang;
    const altTrailerLang: MediaLang = trailerLang === "en" ? "zh_TW" : "en";
    const shotLang = pickedShotLang ?? artLang;
    const keyartLang = pickedKeyartLang ?? artLang;

    useEffect(() => {
        return () => {
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        };
    }, []);

    const handleCopyFactSheet = useCallback(async () => {
        const lines = [
            `${c.title} (${c.altTitle})`,
            c.tagline,
            "",
            ...c.facts.map(([k, v]) => `${k}: ${v}`),
            "",
            `Steam: ${STEAM_URL}`,
            `Discord: ${DISCORD_URL}`,
            `Website: https://ulsome.com`,
            ...(PRESS_EMAIL ? [`Email: ${PRESS_EMAIL}`] : []),
        ];
        const text = lines.join("\n");
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
            } else {
                const ta = document.createElement("textarea");
                ta.value = text;
                ta.style.position = "fixed";
                ta.style.opacity = "0";
                document.body.appendChild(ta);
                ta.focus();
                ta.select();
                document.execCommand("copy");
                document.body.removeChild(ta);
            }
            setCopied(true);
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
            copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
        } catch {
            // Silently ignore if clipboard is blocked by browser context.
        }
    }, [c]);

    const gifItems = useMemo<LightboxItem[]>(
        () =>
            GIFS.map((g) => {
                const href = `${BASE}/gifs/forma_setback_${g.id}.gif`;
                return {
                    src: href,
                    downloadHref: href,
                    caption: locale === "zh" ? g.zh : g.en,
                    meta: "600×338 GIF",
                };
            }),
        [locale],
    );

    const screenshotItems = useMemo<LightboxItem[]>(() => {
        const gameplay = GAMEPLAY_SHOTS.map((s) => {
            const href = `${BASE}/screenshots/gameplay/forma_setback_${s.id}.png`;
            return {
                src: href,
                downloadHref: href,
                caption: locale === "zh" ? s.zh : s.en,
                meta: "1920×1080 PNG",
            };
        });
        const titleHref = `${BASE}/screenshots/title/forma_setback_08_title_screen_${shotLang}.png`;
        gameplay.push({
            src: titleHref,
            downloadHref: titleHref,
            caption: c.titleShotCaption[shotLang],
            meta: "1920×1080 PNG",
        });
        return gameplay;
    }, [locale, shotLang, c.titleShotCaption]);

    const keyartItems = useMemo<LightboxItem[]>(
        () =>
            KEYART.map((k) => {
                const href = `${BASE}/keyart/${k.file}_${keyartLang}.png`;
                return {
                    src: href,
                    downloadHref: href,
                    caption: locale === "zh" ? k.zh : k.en,
                    meta: `${k.size} PNG`,
                };
            }),
        [locale, keyartLang],
    );

    const activeItems = lightbox
        ? lightbox.group === "gifs"
            ? gifItems
            : lightbox.group === "screenshots"
                ? screenshotItems
                : keyartItems
        : [];

    const closeLightbox = useCallback(() => setLightbox(null), []);
    const changeLightboxIndex = useCallback((next: number) => {
        setLightbox((prev) => (prev ? { ...prev, index: next } : null));
    }, []);

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <SiteNav />

            <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 flex-1">
                <Link href="/presskit/" className="inline-block mt-4 text-sm text-white/60 hover:text-primary transition-colors">
                    {c.back}
                </Link>

                {/* Hero */}
                <header className="pt-4 sm:pt-6 pb-10">
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">{c.kicker}</p>
                    <h1 className="mt-2 font-heading font-black text-white text-4xl sm:text-6xl">
                        {c.title} <span className="text-white/50 text-2xl sm:text-4xl font-bold">{c.altTitle}</span>
                    </h1>
                    <p className="mt-3 text-lg sm:text-xl text-white/80">{c.tagline}</p>

                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={`${BASE}/keyart/thumb/forma_setback_keyart_1232x706_${artLang}.jpg`}
                        alt={c.title}
                        className="mt-8 w-full rounded-xl border border-white/10"
                    />

                    <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <nav aria-label="Sections" className="flex flex-wrap gap-2">
                            {c.nav.map((label, i) => (
                                <a
                                    key={SECTION_IDS[i]}
                                    href={`#${SECTION_IDS[i]}`}
                                    className="rounded-full border border-white/15 px-3.5 py-1.5 text-sm text-white/75 hover:text-white hover:border-white/40 transition-colors"
                                >
                                    {label}
                                </a>
                            ))}
                        </nav>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            <DownloadButton href={`${BASE}/zip/forma_setback_presskit.zip`} label={c.downloadKit} primary />
                            <a
                                href={STEAM_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-4 py-2.5 text-sm font-bold text-white/85 hover:border-white/50 hover:text-white transition-colors"
                            >
                                {c.steamBtn}
                            </a>
                        </div>
                    </div>
                    <p className="mt-2.5 text-xs text-white/45 lg:text-right">{c.downloadKitNote}</p>
                </header>

                <div className="grid gap-x-12 lg:grid-cols-[300px_1fr]">
                    {/* Fact sheet */}
                    <aside id="facts" className="scroll-mt-6 border-t border-white/10 pt-10 pb-12 lg:sticky lg:top-4 lg:self-start">
                        <div className="flex items-center justify-between gap-2 mb-5">
                            <h2 className="font-heading font-bold text-2xl text-white">{c.factsTitle}</h2>
                            <button
                                type="button"
                                onClick={handleCopyFactSheet}
                                className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${copied
                                    ? "border-primary bg-primary text-black"
                                    : "border-white/20 text-white/75 hover:border-primary/60 hover:text-primary"
                                    }`}
                            >
                                {copied ? c.copiedFact : c.copyFact}
                            </button>
                        </div>
                        <dl className="flex flex-col gap-4">
                            {c.facts.map(([k, v]) => (
                                <div key={k}>
                                    <dt className="font-mono text-xs uppercase tracking-wider text-white/50">{k}</dt>
                                    <dd className="mt-0.5 text-white/90 text-sm leading-relaxed">{v}</dd>
                                </div>
                            ))}
                            <div>
                                <dt className="font-mono text-xs uppercase tracking-wider text-white/50">{c.linksTitle}</dt>
                                <dd className="mt-1 flex flex-col gap-1 text-sm">
                                    <a href={STEAM_URL} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{c.steam}</a>
                                    <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{c.discord}</a>
                                    <a href="https://ulsome.com" className="text-primary hover:underline">{c.website}</a>
                                </dd>
                            </div>
                        </dl>
                    </aside>

                    <div className="min-w-0">
                        <Section id="description" title={c.descTitle}>
                            <div className="flex flex-col gap-4 text-white/85 leading-relaxed text-base sm:text-lg">
                                {c.desc.map((p, i) => <p key={i}>{p}</p>)}
                            </div>

                            <div className="mt-6 rounded-xl border border-primary/35 bg-primary/[0.06] px-5 py-4">
                                <p className="font-bold text-primary text-sm uppercase tracking-wider">{c.demoBoxTitle}</p>
                                <p className="mt-1.5 text-sm text-white/85 leading-relaxed">{c.demoBoxBody}</p>
                            </div>

                            <h3 className="mt-8 mb-2 font-bold text-white">{c.historyTitle}</h3>
                            <p className="text-white/80 leading-relaxed">{c.history}</p>
                        </Section>

                        <Section id="features" title={c.featuresTitle}>
                            <ul className="grid gap-4 sm:grid-cols-2">
                                {c.features.map(([h, body]) => (
                                    <li key={h} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                                        <p className="font-bold text-white">{h}</p>
                                        <p className="mt-1.5 text-sm text-white/75 leading-relaxed">{body}</p>
                                    </li>
                                ))}
                            </ul>
                        </Section>

                        <Section id="trailer" title={c.trailerTitle}>
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                <LangToggle value={trailerLang} onChange={setTrailerLang} labels={c.mediaLang} />
                                <p className="text-sm text-white/60">{c.trailerNote}</p>
                            </div>

                            <video
                                key={trailerLang}
                                controls
                                preload="metadata"
                                poster={`${BASE}/video/trailer_poster.jpg`}
                                className="w-full rounded-xl border border-white/10 bg-black"
                            >
                                <source src={`${BASE}/video/forma_setback_trailer_v4_${trailerLang}.mp4`} type="video/mp4" />
                            </video>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                <DownloadButton
                                    href={`${BASE}/video/forma_setback_trailer_v4_${trailerLang}.mp4`}
                                    label={`${c.downloadVideo} (${c.mediaLang[trailerLang]})`}
                                />
                                <a
                                    href={`${BASE}/video/forma_setback_trailer_v4_${altTrailerLang}.mp4`}
                                    download
                                    className="text-sm text-white/65 hover:text-primary transition-colors underline underline-offset-4"
                                >
                                    {c.altVideoLabel}: {c.mediaLang[altTrailerLang]} MP4
                                </a>
                            </div>

                            <h3 className="mt-10 mb-1.5 font-bold text-white">{c.gifsTitle}</h3>
                            <p className="mb-4 text-sm text-white/60">{c.gifsNote}</p>
                            <div className="grid gap-4 sm:grid-cols-2">
                                {GIFS.map((g, idx) => (
                                    <button
                                        key={g.id}
                                        type="button"
                                        onClick={() => setLightbox({ group: "gifs", index: idx })}
                                        className="group text-left cursor-zoom-in"
                                    >
                                        <div className="overflow-hidden rounded-lg border border-white/10 group-hover:border-primary/60 transition-colors">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={`${BASE}/gifs/forma_setback_${g.id}.gif`}
                                                alt={locale === "zh" ? g.zh : g.en}
                                                loading="lazy"
                                                className="w-full"
                                            />
                                        </div>
                                        <span className="mt-1.5 block text-xs text-white/60 group-hover:text-white/90 transition-colors">
                                            {locale === "zh" ? g.zh : g.en}
                                        </span>
                                    </button>
                                ))}
                            </div>
                            <div className="mt-5">
                                <DownloadButton href={`${BASE}/zip/forma_setback_gifs.zip`} label={`${c.downloadAll} (GIF)`} />
                            </div>
                        </Section>

                        <Section id="screenshots" title={c.shotsTitle}>
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                                <LangToggle value={shotLang} onChange={setShotLang} labels={c.mediaLang} />
                                <DownloadButton
                                    href={`${BASE}/zip/forma_setback_screenshots_${shotLang}.zip`}
                                    label={`${c.downloadAll} (${c.mediaLang[shotLang]})`}
                                />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                {GAMEPLAY_SHOTS.map((s, idx) => (
                                    <button
                                        key={s.id}
                                        type="button"
                                        onClick={() => setLightbox({ group: "screenshots", index: idx })}
                                        className="group text-left cursor-zoom-in"
                                    >
                                        <div className="overflow-hidden rounded-lg border border-white/10 group-hover:border-primary/60 transition-colors">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={`${BASE}/screenshots/gameplay/thumb/${s.id}.jpg`}
                                                alt={locale === "zh" ? s.zh : s.en}
                                                loading="lazy"
                                                className="w-full aspect-video object-cover"
                                            />
                                        </div>
                                        <span className="mt-1.5 block text-xs text-white/60 group-hover:text-white/90 transition-colors">
                                            {locale === "zh" ? s.zh : s.en}
                                        </span>
                                    </button>
                                ))}

                                <button
                                    type="button"
                                    onClick={() => setLightbox({ group: "screenshots", index: GAMEPLAY_SHOTS.length })}
                                    className="group text-left cursor-zoom-in"
                                >
                                    <div className="overflow-hidden rounded-lg border border-white/10 group-hover:border-primary/60 transition-colors">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={`${BASE}/screenshots/title/thumb/08_title_screen_${shotLang}.jpg`}
                                            alt={c.titleShotCaption[shotLang]}
                                            loading="lazy"
                                            className="w-full aspect-video object-cover"
                                        />
                                    </div>
                                    <span className="mt-1.5 block text-xs text-white/60 group-hover:text-white/90 transition-colors">
                                        {c.titleShotCaption[shotLang]}
                                    </span>
                                </button>
                            </div>
                            <p className="mt-4 text-sm text-white/60">{c.shotsNote}</p>
                        </Section>

                        <Section id="keyart" title={c.keyartTitle}>
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                                <LangToggle value={keyartLang} onChange={setKeyartLang} labels={c.mediaLang} />
                                <DownloadButton href={`${BASE}/zip/forma_setback_keyart.zip`} label={c.downloadAll} />
                            </div>
                            <p className="mb-5 text-sm text-white/65">{c.keyartNote}</p>
                            {/* flex-grow = aspect ratio keeps both images the same height on one row */}
                            <div className="flex flex-col gap-4 sm:flex-row">
                                {KEYART.map((k, idx) => {
                                    const name = `${k.file}_${keyartLang}`;
                                    return (
                                        <button
                                            key={k.file}
                                            type="button"
                                            onClick={() => setLightbox({ group: "keyart", index: idx })}
                                            className="group block min-w-0 text-left cursor-zoom-in"
                                            style={{ flex: `${k.aspect} 1 0%` }}
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={`${BASE}/keyart/thumb/${name}.jpg`}
                                                alt={locale === "zh" ? k.zh : k.en}
                                                loading="lazy"
                                                className="w-full rounded-lg border border-white/10 group-hover:border-primary/60 transition-colors"
                                            />
                                            <span className="mt-1.5 block font-mono text-xs text-white/50 group-hover:text-white/80 transition-colors">
                                                {k.size} PNG
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </Section>

                        <Section id="credits" title={c.creditsTitle}>
                            <dl className="flex flex-col gap-3">
                                {c.credits.map(([name, role]) => (
                                    <div key={name}>
                                        <dt className="font-bold text-white">{name}</dt>
                                        <dd className="text-white/70 text-sm">{role}</dd>
                                    </div>
                                ))}
                            </dl>
                        </Section>

                        <Section id="contact" title={c.contactTitle}>
                            <p className="text-white/80">{c.contactBody}</p>
                            <ul className="mt-3 flex flex-col gap-1.5">
                                {PRESS_EMAIL && (
                                    <li>
                                        <span className="text-white/50 mr-2">{c.email}</span>
                                        <a href={`mailto:${PRESS_EMAIL}`} className="text-primary hover:underline">{PRESS_EMAIL}</a>
                                    </li>
                                )}
                                <li>
                                    <span className="text-white/50 mr-2">{c.discord}</span>
                                    <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{DISCORD_URL.replace("https://", "")}</a>
                                </li>
                                <li>
                                    <span className="text-white/50 mr-2">Steam</span>
                                    <a href={STEAM_URL} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{STEAM_URL.replace("https://", "")}</a>
                                </li>
                            </ul>
                            <p className="mt-8 text-sm text-white/55 leading-relaxed max-w-2xl">{c.usage}</p>
                        </Section>
                    </div>
                </div>
            </main>

            <SiteFooter />

            <MediaLightbox
                items={activeItems}
                index={lightbox?.index ?? null}
                onClose={closeLightbox}
                onChangeIndex={changeLightboxIndex}
                labels={c.lightbox}
            />
        </div>
    );
}
