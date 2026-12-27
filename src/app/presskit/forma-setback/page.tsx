"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";

// Files come from scripts/build_presskit_forma_setback.py (copied out of the game repo).
const BASE = "/presskit/forma-setback";
const STEAM_URL = "https://store.steampowered.com/app/3393020/";
const DISCORD_URL = "https://discord.gg/CU5dwG4aG";
// Leave empty to hide the email line; press is then pointed to Discord and Steam.
const PRESS_EMAIL = "otis@ulsome.com";

const SHOTS = [
    "01_gravity_stepping_stone_L16",
    "02_laser_shield_L64",
    "03_moving_tracks_L66",
    "04_crumble_reverse_bridge_L109",
    "05_echo_bridge_L12",
    "06_reverse_elevator_L67",
    "07_finale_convergence_L89",
    "08_title_screen",
];

const KEYART = [
    { file: "forma_setback_keyart_1232x706", size: "1232×706", aspect: 1232 / 706 },
    { file: "forma_setback_vertical_748x896", size: "748×896", aspect: 748 / 896 },
];

const GIFS = ["01_rewind_freeze", "02_laser_shield", "03_gravity_wall", "04_reverse_elevator"];

type ShotLang = "en" | "zh_TW";

const content = {
    en: {
        kicker: "Press Kit",
        title: "Forma Setback",
        altTitle: "逆時筆記",
        tagline: "Sketch your past. Solve your present.",
        nav: ["Fact Sheet", "Description", "Features", "Trailer", "Screenshots", "Key Art", "Credits", "Contact"],
        factsTitle: "Fact Sheet",
        facts: [
            ["Developer", "ULSOME"],
            ["Publisher", "Self-published"],
            ["Release date", "TBA — Steam Early Access, free demo first"],
            ["Platforms", "Windows (Steam)"],
            ["Price", "TBA"],
            ["Genre", "Puzzle platformer · time manipulation"],
            ["Languages", "English, Traditional Chinese (interface & text)"],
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
            "Echoes freeze in place the instant you rewind, even mid-jump, so they become stepping stones, shields and ferries. Gravity walls give each body its own floor, and reverse rounds send your past walking backward through time. Every page is a compact puzzle built around a single “Aha!” twist — no twitch reflexes, instant retries, no filler.",
        ],
        historyTitle: "About the project",
        history:
            "Forma Setback is a solo indie project by Otis Chang. It grew out of Chrono Echo, a small browser prototype about cooperating with your own recorded past, and was rebuilt as a full puzzle game with a hand-drawn notebook look, where every rule is written on the page in ink colors: black for terrain, red for danger, highlighter yellow for goals and switches, green for gravity.",
        featuresTitle: "Features",
        features: [
            ["Freeze mid-air", "Rewind at any moment. Your past self freezes where it stood — even at the top of a jump — and becomes a stepping stone or moving ferry."],
            ["Echoes as laser shields", "Red-ink lasers can't pass through solid echoes. Put a past self in the line of fire so the present you can run through."],
            ["Four-way gravity walls", "Highlighter-green walls change gravity only for the body that touches them. One of you runs on the floor while another holds a switch on the ceiling."],
            ["The world moves forward, your past walks backward", "Reverse rounds turn a jump down a shaft into an elevator flying back up, and pull collapsed bridges back together."],
            ["Readable at a glance", "Every rule lives on the page in ink colors; instant retries keep the focus on thinking, not reflexes."],
            ["Accessible", "Full rebinding, auto-switching keyboard / Xbox / PlayStation hand-drawn prompts, Large Text mode and a line-wobble toggle."],
        ] as [string, string][],
        trailerTitle: "Trailer",
        trailerNote: "44-second gameplay trailer, 1920×1080.",
        downloadVideo: "Download MP4",
        gifsTitle: "Gameplay GIFs",
        shotsTitle: "Screenshots",
        shotsNote: "1920×1080 PNG. Click an image for full size.",
        shotLang: { en: "English UI", zh_TW: "Chinese UI" } as Record<ShotLang, string>,
        keyartTitle: "Key Art",
        keyartNote: "PNG, English and Traditional Chinese versions included in the download.",
        downloadAll: "Download all",
        creditsTitle: "Credits",
        credits: [["Otis Chang (OtisJester)", "Design, programming, art, audio"]] as [string, string][],
        contactTitle: "Contact",
        contactBody: "For press inquiries, review keys and interviews:",
        email: "Email",
        discord: "Discord",
        usage: "You may use these assets in coverage of Forma Setback. Videos and screenshots may be used in reviews, previews and streams, including monetized ones.",
    },
    zh: {
        kicker: "媒體資料",
        title: "逆時筆記",
        altTitle: "Forma Setback",
        tagline: "刻劃過往，破解當下。",
        nav: ["基本資料", "遊戲介紹", "特色", "預告片", "截圖", "主視覺", "製作", "聯絡"],
        factsTitle: "基本資料",
        facts: [
            ["開發者", "ULSOME"],
            ["發行", "獨立自發行"],
            ["發售日", "未定——Steam 搶先體驗，先推出免費試玩版"],
            ["平台", "Windows（Steam）"],
            ["售價", "未定"],
            ["類型", "解謎平台・時間操控"],
            ["語言", "繁體中文、英文（介面與文字）"],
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
            "回溯的瞬間，過去的自己會原地定格，哪怕正跳在半空，也能成為踏腳石、擋光盾牌或移動渡船。重力牆讓每個身體各自擁有自己的地面，逆時輪則讓過去的你倒著走回時間裡。每一頁都是圍繞一個「恍然大悟」的精巧謎題：不考手速、一鍵重試、零灌水。",
        ],
        historyTitle: "關於這個專案",
        history:
            "《逆時筆記》是 Otis Chang 獨立開發的作品，前身是一個與「自己錄下的過去」合作的網頁原型 Chrono Echo，之後重新打造成完整的解謎遊戲，採用手繪筆記本風格，所有規則都用墨水顏色寫在紙面上：黑筆是地形、紅筆是危險、螢光黃是終點與開關、螢光綠是重力。",
        featuresTitle: "特色",
        features: [
            ["半空定格", "隨時回溯，過去的自己會停在當下的位置——就算正在跳躍最高點——變成空中踏腳石或移動渡船。"],
            ["分身就是擋光盾牌", "紅筆雷射穿不過實體分身。讓上一輪的自己站上火線，掩護現在的你衝向終點。"],
            ["四向重力牆", "觸碰螢光綠牆面只改變那一個身體的重力。一個你在地板奔跑，另一個你倒吊在天花板踩住開關。"],
            ["世界往前，你的過去倒著走", "逆時輪把跳下深井的分身變成倒飛回崖頂的電梯，讓踩塌的橋逆流重組。"],
            ["一眼讀懂", "規則全用墨水顏色寫在紙面上；一鍵重試，專心動腦，不考反應。"],
            ["無障礙支援", "完整改鍵、自動切換鍵盤／Xbox／PlayStation 手繪圖示、大字級與關閉線條抖動。"],
        ] as [string, string][],
        trailerTitle: "預告片",
        trailerNote: "44 秒實機預告片，1920×1080。",
        downloadVideo: "下載 MP4",
        gifsTitle: "實機 GIF",
        shotsTitle: "截圖",
        shotsNote: "1920×1080 PNG，點圖看原尺寸。",
        shotLang: { en: "英文介面", zh_TW: "中文介面" } as Record<ShotLang, string>,
        keyartTitle: "主視覺",
        keyartNote: "PNG，下載檔內含中英文版本。",
        downloadAll: "全部下載",
        creditsTitle: "製作",
        credits: [["Otis Chang（OtisJester）", "設計、程式、美術、音效"]] as [string, string][],
        contactTitle: "聯絡",
        contactBody: "媒體採訪、評測序號與訪談請洽：",
        email: "Email",
        discord: "Discord",
        usage: "報導《逆時筆記》時可自由使用本頁素材；影片與截圖可用於評測、試玩與直播（含營利頻道）。",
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

function DownloadButton({ href, label }: { href: string; label: string }) {
    return (
        <a
            href={href}
            download
            className="inline-flex items-center gap-2 rounded-lg border border-primary/60 px-4 py-2 text-sm font-bold text-primary hover:bg-primary hover:text-black transition-colors"
        >
            ↓ {label}
        </a>
    );
}

export default function FormaSetbackPressKit() {
    const { locale } = useLanguage();
    const c = content[locale];
    const artLang: ShotLang = locale === "zh" ? "zh_TW" : "en";
    // Screenshots follow the page language until the reader picks a tab.
    const [pickedShotLang, setShotLang] = useState<ShotLang | null>(null);
    const shotLang = pickedShotLang ?? artLang;

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <SiteNav />

            <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 flex-1">
                {/* Hero */}
                <header className="pt-6 sm:pt-10 pb-10">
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
                    <nav aria-label="Sections" className="mt-6 flex flex-wrap gap-2">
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
                </header>

                <div className="grid gap-x-12 lg:grid-cols-[300px_1fr]">
                    {/* Fact sheet */}
                    <aside id="facts" className="scroll-mt-6 border-t border-white/10 pt-10 pb-12 lg:sticky lg:top-4 lg:self-start">
                        <h2 className="font-heading font-bold text-2xl text-white mb-5">{c.factsTitle}</h2>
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
                            <video
                                controls
                                preload="metadata"
                                poster={`${BASE}/keyart/thumb/forma_setback_keyart_1232x706_${artLang}.jpg`}
                                className="w-full rounded-xl border border-white/10 bg-black"
                            >
                                <source src={`${BASE}/video/forma_setback_trailer_44s.mp4`} type="video/mp4" />
                            </video>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm text-white/60">{c.trailerNote}</p>
                                <DownloadButton href={`${BASE}/video/forma_setback_trailer_44s.mp4`} label={c.downloadVideo} />
                            </div>

                            <h3 className="mt-10 mb-4 font-bold text-white">{c.gifsTitle}</h3>
                            <div className="grid gap-4 sm:grid-cols-2">
                                {GIFS.map((g) => (
                                    <a key={g} href={`${BASE}/gifs/forma_setback_${g}.gif`} target="_blank" rel="noopener noreferrer">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={`${BASE}/gifs/forma_setback_${g}.gif`} alt="" loading="lazy" className="w-full rounded-lg border border-white/10" />
                                    </a>
                                ))}
                            </div>
                            <div className="mt-4">
                                <DownloadButton href={`${BASE}/zip/forma_setback_gifs.zip`} label={`${c.downloadAll} (GIF)`} />
                            </div>
                        </Section>

                        <Section id="screenshots" title={c.shotsTitle}>
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex gap-2" role="group">
                                    {(["en", "zh_TW"] as ShotLang[]).map((l) => (
                                        <button
                                            key={l}
                                            type="button"
                                            onClick={() => setShotLang(l)}
                                            aria-pressed={shotLang === l}
                                            className={`rounded-full px-4 py-1.5 text-sm font-bold transition-colors cursor-pointer ${shotLang === l
                                                ? "bg-primary text-black"
                                                : "border border-white/15 text-white/75 hover:text-white hover:border-white/40"
                                                }`}
                                        >
                                            {c.shotLang[l]}
                                        </button>
                                    ))}
                                </div>
                                <DownloadButton href={`${BASE}/zip/forma_setback_screenshots_${shotLang}.zip`} label={`${c.downloadAll} (${c.shotLang[shotLang]})`} />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                {SHOTS.map((s) => (
                                    <a
                                        key={s}
                                        href={`${BASE}/screenshots/${shotLang}/forma_setback_${s}_${shotLang}.png`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block overflow-hidden rounded-lg border border-white/10 hover:border-primary/60 transition-colors"
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={`${BASE}/screenshots/${shotLang}/thumb/${s}.jpg`} alt="" loading="lazy" className="w-full aspect-video object-cover" />
                                    </a>
                                ))}
                            </div>
                            <p className="mt-3 text-sm text-white/60">{c.shotsNote}</p>
                        </Section>

                        <Section id="keyart" title={c.keyartTitle}>
                            <p className="mb-5 text-white/70">{c.keyartNote}</p>
                            {/* flex-grow = aspect ratio keeps both images the same height on one row */}
                            <div className="flex flex-col gap-4 sm:flex-row">
                                {KEYART.map((k) => {
                                    const name = `${k.file}_${artLang}`;
                                    return (
                                        <a
                                            key={k.file}
                                            href={`${BASE}/keyart/${name}.png`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="group block min-w-0"
                                            style={{ flex: `${k.aspect} 1 0%` }}
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={`${BASE}/keyart/thumb/${name}.jpg`} alt="" loading="lazy" className="w-full rounded-lg border border-white/10 group-hover:border-primary/60 transition-colors" />
                                            <span className="mt-1.5 block font-mono text-xs text-white/50">{k.size}</span>
                                        </a>
                                    );
                                })}
                            </div>
                            <div className="mt-5">
                                <DownloadButton href={`${BASE}/zip/forma_setback_keyart.zip`} label={c.downloadAll} />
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
        </div>
    );
}
