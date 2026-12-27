import type { Locale } from "@/locales/dictionary";
import type { PressAsset, PressFact } from "@/locales/presskit";

// Awards and press quotes are hidden for now; set to true to show them again.
// The data fields stay in presskit.ts so entries can be filled in ahead.
export const SHOW_AWARDS_AND_QUOTES = false;

export const PRESS_LABELS: Record<Locale, Record<string, string>> = {
    en: {
        title: "Press Kit",
        intro: "Facts, logos and contact for press, streamers and event organisers. Everything here is free to use when writing about ULSOME.",
        factsheet: "Factsheet",
        description: "About the studio",
        logos: "Logos",
        logos_note: "Dark logo for light backgrounds, white logo for dark ones. Keep clear space around it; do not stretch it or use more than one colour.",
        contact: "Contact",
        games: "Game press kits",
        games_empty: "Press kits for each game will appear here once a title has public material.",
        about_game: "About the game",
        features: "Features",
        videos: "Videos",
        screenshots: "Screenshots",
        screenshots_note: "Click an image to open the full-size file.",
        awards: "Awards & selections",
        quotes: "Press",
        download_all: "Download everything (.zip)",
        sample: "Layout preview: shown only in dev",
        open_kit: "Open press kit →",
        back: "← All press kits",
        not_found: "This press kit does not exist.",
        studio_kit: "ULSOME studio",
        about_link_note: "Studio factsheet, logos and contact.",
        nav_label: "Sections",
        download: "Download",
        download_all_short: "Download all",
        contact_intro: "Press enquiries, review keys and interviews:",
        usage: "You are free to use everything on this page when covering the game, including videos and screenshots in reviews, previews and streams (monetised channels included).",
    },
    zh: {
        title: "媒體資料",
        intro: "給媒體、實況主與活動主辦單位的基本資料、標誌與聯絡方式。報導 ULSOME 時可自由使用。",
        factsheet: "基本資料",
        description: "工作室簡介",
        logos: "標誌",
        logos_note: "深色版用於淺色背景，白色版用於深色背景。請保留周圍留白，不要拉伸變形，也不要使用多種顏色。",
        contact: "聯絡",
        games: "遊戲媒體資料",
        games_empty: "作品有公開素材後，各款遊戲的媒體資料會放在這裡。",
        about_game: "遊戲介紹",
        features: "特色",
        videos: "影片",
        screenshots: "截圖",
        screenshots_note: "點圖片可開啟原尺寸檔案。",
        awards: "獲獎與入選",
        quotes: "媒體評語",
        download_all: "下載全部素材（.zip）",
        sample: "版面預覽：僅在開發模式顯示",
        open_kit: "查看完整媒體資料 →",
        back: "← 所有媒體資料",
        not_found: "找不到這份媒體資料。",
        studio_kit: "ULSOME 工作室",
        about_link_note: "工作室基本資料、標誌與聯絡方式。",
        nav_label: "頁內導覽",
        download: "下載",
        download_all_short: "全部下載",
        contact_intro: "媒體採訪、評測序號與訪談請洽：",
        usage: "報導本作時可自由使用本頁所有素材；影片與截圖可用於評測、試玩與直播（含營利頻道）。",
    },
};

export function SectionTitle({ children }: { children: React.ReactNode }) {
    return <h3 className="font-heading font-bold text-lg text-white mb-3">{children}</h3>;
}

export function SampleBadge({ children }: { children: React.ReactNode }) {
    return (
        <span className="inline-block rounded bg-amber-400/15 border border-amber-400/40 px-2 py-0.5 text-xs font-bold text-amber-300">
            {children}
        </span>
    );
}

export function FactList({ facts }: { facts: PressFact[] }) {
    const shown = facts.filter((f) => f.value);
    if (shown.length === 0) return null;
    return (
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {shown.map((f) => (
                <div key={f.label} className="contents">
                    <dt className="text-white/50">{f.label}</dt>
                    <dd className="text-white/90">
                        {f.href ? (
                            <a
                                href={f.href}
                                target={/^(\/|mailto:)/.test(f.href) ? undefined : "_blank"}
                                rel="noopener noreferrer"
                                className="text-primary hover:text-white transition-colors border-b border-primary/30"
                            >
                                {f.value}
                            </a>
                        ) : (
                            f.value
                        )}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export function DownloadButton({ href, label }: { href: string; label: string }) {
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

/** Logo cards: a preview (light or dark panel, or both) and one link per file. */
export function AssetGrid({ assets }: { assets: PressAsset[] }) {
    return (
        <div className="grid gap-4 sm:grid-cols-3">
            {assets.map((asset) => (
                <div key={asset.label} className="rounded-xl border border-white/10 overflow-hidden">
                    <div className="grid grid-cols-1" style={{ gridTemplateColumns: asset.previewDark ? "1fr 1fr" : undefined }}>
                        <div className={`h-36 flex items-center justify-center p-5 ${asset.previewBg === "dark" ? "bg-black/40" : "bg-[#eef1f4]"}`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={asset.preview} alt={asset.label} className="max-h-full max-w-full object-contain" />
                        </div>
                        {asset.previewDark && (
                            <div className="h-36 flex items-center justify-center p-5 bg-[#080a0f]">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={asset.previewDark} alt="" className="max-h-full max-w-full object-contain" />
                            </div>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                        <span className="text-sm text-white/85">{asset.label}</span>
                        <span className="flex flex-wrap gap-1.5">
                            {asset.files.map((f) => (
                                <a
                                    key={f.href}
                                    href={f.href}
                                    download
                                    className="rounded border border-white/20 px-2 py-0.5 text-xs font-bold text-white/80 hover:border-primary hover:text-primary transition-colors"
                                >
                                    {f.format}
                                </a>
                            ))}
                        </span>
                    </div>
                </div>
            ))}
        </div>
    );
}
