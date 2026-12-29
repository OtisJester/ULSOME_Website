export type Locale = 'en' | 'zh';

export type GamePlatform = 'steam' | 'android' | 'ios' | 'web' | 'presskit';

export interface GameLink {
    platform: GamePlatform;
    url: string;
}

export type GameStatus = 'Released' | 'Coming Soon';

export type GameCategory = 'past' | 'developing' | 'prototype';

export interface Game {
    id: string;
    category: GameCategory;
    title: string;
    role: string;
    description: string;
    details?: string[];
    tags: string[];
    status: GameStatus;
    links: GameLink[];
    thumbnailGradient: string;
    /** Local cover image; Steam titles fall back to their store header image. */
    cover?: string;
}

// Structural data shared by every locale — edit links/status/category once here.
const gamesBase: Omit<Game, 'title' | 'role' | 'description' | 'details' | 'tags'>[] = [
    {
        id: "forma-setback",
        category: "developing",
        status: "Coming Soon",
        links: [
            { platform: 'steam', url: 'https://store.steampowered.com/app/3393020/' },
            { platform: 'presskit', url: '/presskit/forma-setback/' }
        ],
        thumbnailGradient: "from-amber-900 to-slate-900",
    },
    {
        id: "super-real-ai",
        category: "developing",
        status: "Coming Soon",
        links: [
            { platform: 'steam', url: 'https://store.steampowered.com/app/4077630/Super_Real_AI/' }
        ],
        thumbnailGradient: "from-cyan-950 to-slate-900",
        // Newer Steam apps serve the header from a hashed path; update if the store header changes.
        cover: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4077630/3e57e8b4ffdae16364bd267361295cc72db0f143/header.jpg",
    },
    {
        id: "arie-moonprayer",
        category: "past",
        status: "Coming Soon",
        links: [
            { platform: 'steam', url: 'https://store.steampowered.com/app/2476690/ARIE/' }
        ],
        thumbnailGradient: "from-gray-600 to-slate-900",
    },
    {
        id: "opus-echo",
        category: "past",
        status: "Released",
        links: [
            { platform: 'steam', url: 'https://store.steampowered.com/app/1504500/OPUS/' }
        ],
        thumbnailGradient: "from-indigo-500 to-cyan-900",
    },
    {
        id: "rocket-prologue",
        category: "past",
        status: "Released",
        links: [
            { platform: 'steam', url: 'https://store.steampowered.com/app/910460/Rocket_of_Whispers_Prologue/' }
        ],
        thumbnailGradient: "from-gray-600 to-slate-900",
    },
    {
        id: "realm-chronicle",
        category: "past",
        status: "Released",
        links: [
            { platform: 'android', url: 'https://play.google.com/store/apps/details?id=com.sheena3d.rc&pcampaignid=web_share' }
        ],
        thumbnailGradient: "from-red-600 to-orange-900",
    },
    // Listed newest-first (matching developing and past).
    {
        id: "gridlock-1984",
        category: "prototype",
        status: "Released",
        links: [
            { platform: 'web', url: '/play/gridlock-1984/index.html' }
        ],
        thumbnailGradient: "from-amber-700 to-slate-900",
        cover: "/images/play/gridlock-1984.svg",
    },
    {
        id: "loopline",
        category: "prototype",
        status: "Released",
        links: [
            { platform: 'web', url: '/play/loopline/index.html' }
        ],
        thumbnailGradient: "from-indigo-800 to-stone-700",
        cover: "/images/play/loopline.jpg",
    },
    {
        id: "outnumbered",
        category: "prototype",
        status: "Released",
        links: [
            { platform: 'web', url: '/play/outnumbered/index.html' }
        ],
        thumbnailGradient: "from-red-800 to-stone-900",
        cover: "/images/play/outnumbered.jpg",
    },
    {
        id: "ring-toss",
        category: "prototype",
        status: "Released",
        links: [
            { platform: 'web', url: '/play/ring-toss/index.html' }
        ],
        thumbnailGradient: "from-pink-600 to-amber-900",
        cover: "/images/play/ring-toss.jpg",
    },
    {
        id: "chrono-echo",
        category: "prototype",
        status: "Released",
        links: [
            { platform: 'web', url: '/play/chrono-echo/index.html' }
        ],
        thumbnailGradient: "from-cyan-700 to-slate-900",
        cover: "/images/play/chrono-echo.jpg",
    },
];

interface GameText {
    title: string;
    role: string;
    description: string;
    details?: string[];
    tags: string[];
    cover?: string;
}

const gamesText: Record<Locale, Record<string, GameText>> = {
    en: {
        "forma-setback": {
            title: "Forma Setback",
            role: "Solo Developer",
            description: "A 2D time-rewind puzzle platformer. Cooperate with yourself within 10 seconds! Here, only you can help yourself: your past self, your present self, or your future self walking backward through time.",
            details: [
                "Solo Developer"
            ],
            tags: ["Puzzle Platformer", "Time Loop", "Godot", "Steam"],
            cover: "/presskit/forma-setback/keyart/thumb/forma_setback_header_920x430_en.jpg",
        },
        "super-real-ai": {
            title: "Super Real AI",
            role: "Game Design",
            description: "",
            details: [
                "Game Design"
            ],
            tags: ["Simulation", "AI", "Dystopian", "Narrative"],
        },
        "arie-moonprayer": {
            title: "ARIE: Moonprayer",
            role: "Environment Design · Puzzle Design",
            description: "",
            details: [
                "Environment Design",
                "Puzzle Design"
            ],
            tags: ["Adventure", "Narrative", "Puzzle"],
        },
        "opus-echo": {
            title: "OPUS: Echo of Starsong",
            role: "Level Design",
            description: "",
            details: [
                "Level Design"
            ],
            tags: ["Adventure", "Narrative", "Puzzle"],
        },
        "rocket-prologue": {
            title: "Rocket of Whispers: Prologue",
            role: "Prototype",
            description: "",
            details: [
                "prototype"
            ],
            tags: ["Adventure"],
        },
        "realm-chronicle": {
            title: "Realm Chronicle Tactics",
            role: "Level Design · Numerical Design · Narrative Design",
            description: "",
            details: [
                "Level Design",
                "Numerical Design",
                "Narrative Design"
            ],
            tags: ["SRPG", "Tactics", "Mobile"],
        },
        "chrono-echo": {
            title: "Chrono Echo: 10s Rewind",
            role: "Solo Design & Prototype",
            description: "A stage-based 2D puzzle platformer where you have 10 seconds to reach the goal. Triggering a Rewind (or touching a trap with Rewind charges left) resets the clock while your past self replays its actions and freezes in place as a solid foothold or laser shield.",
            details: [
                "10-Second Goal Door Timer",
                "Solid Echo Obstacle & Foothold (Manual Rewind & Auto-Rewind on Trap Death)",
                "Spike & Raycast Laser Traps"
            ],
            tags: ["2D Platformer", "Time Loop", "Puzzle", "Web Playable"],
        },
        "ring-toss": {
            title: "Night Market Ring Toss",
            role: "Solo Design & Prototype",
            description: "A 3D Taiwanese night-market ring toss where whatever you ring is yours. Drinks and souvenirs you win change how you throw, and a boss who keeps raising the stakes pushes you deeper down the stall, act by act.",
            details: [
                "Distance-Scaled Hand-Shake Landing Zone & Throw Traces for Correction",
                "Walk-Along Rope with Limited Throw Angle, Telescope & Picture-in-Picture",
                "Prize Effects (Drinks with Side Effects, Souvenirs) & Permanent Piggy-Bank Upgrades"
            ],
            tags: ["3D", "three.js", "Arcade", "Humor", "Web Playable"],
        },
        "outnumbered": {
            title: "Outnumbered: Ancient Tactics",
            role: "Solo Design & Prototype",
            description: "A minimalist ancient-battle sandbox: paint your troops onto the map with a brush, give them routes or ambush orders, then watch the battle play out. You are always outnumbered 1:2 to 1:4 — win by breaking the enemy's morale with terrain and tactics, across seven battles inspired by famous historical engagements.",
            details: [
                "Brush-Painted Deployment with Route Arrows & Ambush Orders",
                "Momentum-Based Cavalry Charges, Spear Bracing & Stakes",
                "Morale & Rout Cascades; Rivers, Fords, Forests, Marsh, Hills & Cliffs",
                "Scales up to ~4,000 Units at 60 fps"
            ],
            tags: ["Tactics", "Simulation", "Canvas", "Web Playable"],
        },
        "loopline": {
            title: "Loopline",
            role: "Solo Design & Prototype",
            description: "A one-stroke drawing puzzle. Draw a single line of fixed length and it repeats forever from where it ends. Thread every target without touching a black dot. Each level changes how the stroke repeats: unchanged, mirrored along its own direction, or rotated, which turns one line into squares, petals and stars.",
            details: [
                "Three Repeat Rules: Translate, Glide-Mirror & Rotate (Closed Rosettes)",
                "Bounce Edges & Walls, Two-Way Portals",
                "20 Levels Generated from Reference Solutions, All Verified Solvable"
            ],
            tags: ["Puzzle", "Drawing", "Canvas", "Web Playable"],
        },
        "gridlock-1984": {
            title: "GRIDLOCK 1984",
            role: "Solo Design & Prototype",
            description: "A high-voltage power-grid puzzle & tactical duel built on the Abelian Sandpile model. Trip breakers to shed load and trigger surge cascades, bridge standby lines to shield overloaded red substations, and restore every gold power core.",
            details: [
                "5 Guided Tutorials + 15 Strictly Unique-Solution Dispatch Puzzles (20 Levels)",
                "Dual-Action Mode: Trip/Bridge Transmission Lines (−1/+1 Capacity) or Inject Power",
                "Pan & Pinch-to-Zoom Camera for Large Mobile Grids, 2-Player Duel vs 2-Ply AI & Stress Lab"
            ],
            tags: ["Puzzle", "Tactics", "Graph Theory", "Web Playable"],
        },
    },
    zh: {
        "forma-setback": {
            title: "逆時筆記 Forma Setback",
            role: "獨立開發",
            description: "2D 時間回溯解謎平台遊戲。在 10 秒之內與自己同行！在這裡，只有你能幫助自己：過去的你、現在的你，或是逆行時間而來的未來的你",
            details: [
                "獨立開發"
            ],
            tags: ["2D平台解謎", "時間回溯", "Godot", "Steam"],
            cover: "/presskit/forma-setback/keyart/thumb/forma_setback_header_920x430_zh_TW.jpg",
        },
        "super-real-ai": {
            title: "Super Real AI",
            role: "遊戲設計",
            description: "",
            details: [
                "遊戲設計"
            ],
            tags: ["模擬", "AI", "反烏托邦", "敘事"],
        },
        "arie-moonprayer": {
            title: "月詠",
            role: "環境設計 · 謎題設計",
            description: "",
            details: [
                "環境設計",
                "謎題設計"
            ],
            tags: ["冒險", "敘事", "解謎"],
        },
        "opus-echo": {
            title: "OPUS:龍脈常歌",
            role: "關卡設計",
            description: "",
            details: [
                "關卡設計"
            ],
            tags: ["冒險", "敘事", "解謎"],
        },
        "rocket-prologue": {
            title: "靈魂之橋 前傳",
            role: "prototype",
            description: "",
            details: [
                "prototype"
            ],
            tags: ["冒險"],
        },
        "realm-chronicle": {
            title: "境界之詩 Tactics",
            role: "關卡設計 · 數值設計 · 劇情設計",
            description: "",
            details: [
                "關卡設計",
                "數值設計",
                "劇情設計"
            ],
            tags: ["SRPG", "戰棋", "Mobile"],
        },
        "chrono-echo": {
            title: "時空殘響 Chrono Echo",
            role: "獨立設計與開發",
            description: "關卡制 10 秒限時 2D 平台解謎。當發動回溯（或觸碰陷阱觸發死亡自動回溯）後，上一輪的自己會重現動作並在終點定格為實體——可作為立足踏板或幫下一輪的自己擋住致命死光。",
            details: [
                "目標門 10 秒倒數計時器",
                "回溯瞬間定格為四向實體（立足點與障礙物）＆ 死亡自動回溯",
                "致命尖刺與即時遮擋雷射陷阱"
            ],
            tags: ["2D平台解謎", "時間回溯", "原型", "網頁可玩"],
        },
        "ring-toss": {
            title: "夜市套圈圈",
            role: "獨立設計與開發",
            description: "3D 夜市套圈圈，套到什麼就拿走什麼。套中的飲料與紀念品會改變投擲手感，老闆一關比一關刁難，帶你一路往攤位深處闖。",
            details: [
                "隨距離放大的手抖落點範圍＆投擲痕跡修正",
                "沿繩左右走位＋出手角度限制、望遠鏡與子母畫面",
                "道具效果（附副作用的飲料、紀念品）＆撲滿永久升級"
            ],
            tags: ["3D", "three.js", "休閒", "搞笑", "網頁可玩"],
        },
        "outnumbered": {
            title: "以寡擊眾",
            role: "獨立設計與開發",
            description: "極簡古代戰術沙盒：用畫筆把部隊塗在地圖上，指定行軍路線或埋伏，開戰後只能看。兵力永遠只有對方的一半到四分之一——靠地形與戰術打崩敵軍士氣，七場戰役靈感來自半渡而擊、坎尼、溫泉關、背水一戰等知名戰例。",
            details: [
                "畫筆佈陣＋路線箭頭與埋伏指令",
                "依速度計算的騎兵衝擊、槍兵拒馬反制",
                "士氣與潰散連鎖；河流、渡口、森林、沼澤、高地與山壁",
                "最多約四千人同場仍維持 60 fps"
            ],
            tags: ["戰術", "模擬", "原型", "網頁可玩"],
        },
        "loopline": {
            title: "迴線",
            role: "獨立設計與開發",
            description: "一筆畫解謎：畫一段固定長度的線，它會從終點開始不斷重複，穿過所有目標點、避開黑點就過關。每關的重複規則不同——不變、沿筆劃方向鏡像、或旋轉，一條線就能繞出方形、花瓣與星芒。",
            details: [
                "三種重複規則：平移、沿筆劃鏡像、旋轉（封閉花紋）",
                "反彈邊界與反彈牆、雙向傳送門",
                "20 關由參考解生成，全部驗證可解"
            ],
            tags: ["解謎", "畫線", "原型", "網頁可玩"],
        },
        "gridlock-1984": {
            title: "高壓調度 GRIDLOCK 1984",
            role: "獨立設計與開發",
            description: "以阿貝爾沙堆模型打造的電力調度解謎與雙局對弈原型：拉開閘刀降低乘載上限、觸發連鎖湧浪替金色核心區復電，並合上備用線路併聯擴容，保護紅色危急變電所絕不爆站。",
            details: [
                "5 關循序引導教學 ＋ 15 關嚴格唯一順序解調度任務（共 20 關）",
                "改邊控圖機制：拉閘卸載（−1 乘載）／併聯護站（+1 乘載）與送電湧浪",
                "支援拖曳平移與雙指縮放（適配手機直式遊玩）、雙局人機對弈 ＆ 電網壓測實驗室"
            ],
            tags: ["解謎", "策略", "圖論", "原型", "網頁可玩"],
        },
    },
};

const buildGamesList = (locale: Locale): Game[] =>
    gamesBase.map((base) => ({ ...base, ...gamesText[locale][base.id] }));

export const dictionary = {
    en: {
        common: {
            back_home: '← Home',
        },
        nav: {
            home: 'Home',
            games: 'Work',
            blog: 'Devlog',
            about: 'About',
        },
        home: {
            title: 'ULSOME',
            subtitle: '',
            description: 'Indie Game Development focused on elegant rules and deep reflection',
            headline: 'Simple rules.\nGames that run deep.',
            intro: 'The indie studio of Otis Chang. Level and puzzle design on OPUS: Echo of Starsong and ARIE: Moonprayer; now building new ideas as prototypes you can play right in the browser.',
            cta_play: 'Play the latest prototype',
            cta_steam: 'Wishlist on Steam',
            cta_projects: 'See all work',
            cta_about: 'About',
            playable: 'Play in browser',
            in_dev: 'In development',
            shipped: 'Shipped work',
            steam_section: 'On Steam',
            prototypes_section: 'Playable Prototypes',
            view_all: 'All work →',
        },
        about: {
            title: 'About',
            subtitle: 'Identification',
            name: 'Otis Chang',
            role: 'Game Designer & Systems Architect',
            motto: 'Craft sharp, elegant games where simple rules change everything.',
            works_title: 'Past Experience',
            works_note: 'Projects I have worked on, and my part in each.',
            contact_title: 'Website',
            website: 'https://ulsome.com',
            intro: '',
        },
        projects: {
            title: 'Work',
            description: 'Shipped games I worked on, and prototypes you can play in the browser.',
            categories: {
                past: 'Past Projects',
                developing: 'In Development',
                prototype: 'Prototypes',
            },
            contribution_label: 'What I did',
            empty_category: 'Nothing public here yet.',
            status_released: 'Released',
            status_dev: 'In development',
            play: 'Play',
            plays: 'plays',
            steam: 'Steam page',
            android: 'Google Play',
            presskit: 'Press Kit',
            games_list: buildGamesList('en'),
        },
        blog: {
            eyebrow: 'Devlog / Notes',
            title: 'Devlog',
            description: 'Design notes, prototype breakdowns, and lessons learned while building small, deep games.',
            filter_all: 'All',
            lang_all: 'All',
            min_read: 'min read',
            empty: 'No posts match the current filter.',
            back_to_blog: '← Back to Devlog',
            written_in_zh: 'This post is written in Traditional Chinese.',
            written_in_en: 'This post is written in English.',
            related_project: 'Related Project',
            prev_post: '← Previous',
            next_post: 'Next →',
            status_draft: 'Draft',
            status_scheduled: 'Scheduled',
            draft_banner: 'Draft preview — hidden from production builds.',
            scheduled_banner: 'Scheduled post — will publish automatically on',
        },
        private: {
            title: 'Private Archive',
            desc: 'Restricted documents. Sign in with an approved Google account.',
            signIn: 'Sign in with Google',
            signOut: 'Sign out',
            denied: 'This account is not on the access list.',
            loading: 'Loading…',
            empty: 'No documents yet.',
            notConfigured: 'Firebase is not configured.',
            upload: 'Upload HTML',
            uploadId: 'Document ID',
            uploadTitle: 'Title',
            uploadFile: 'HTML file',
            uploadDone: 'Uploaded.',
            back: 'Back to list',
            open: 'Open in new tab',
        },
    },
    zh: {
        common: {
            back_home: '← 返回首頁',
        },
        nav: {
            home: '首頁',
            games: '作品',
            blog: '日誌',
            about: '關於',
        },
        home: {
            title: 'ULSOME',
            subtitle: '',
            description: '專注於極簡規則與深度思考的獨立遊戲開發',
            headline: '規則極簡，\n越玩越深的遊戲。',
            intro: 'Otis Chang 的獨立遊戲工作室。參與過《OPUS：龍脈常歌》《月詠》的關卡與謎題設計，現在把新點子做成可以直接在瀏覽器裡玩的原型。',
            cta_play: '玩最新原型',
            cta_steam: '加入 Steam 願望清單',
            cta_projects: '看全部作品',
            cta_about: '關於',
            playable: '可直接遊玩',
            in_dev: '開發中',
            shipped: '參與作品',
            steam_section: 'Steam 作品',
            prototypes_section: '網頁可玩原型',
            view_all: '看全部作品 →',
        },
        about: {
            title: '關於',
            subtitle: '身份識別',
            name: 'Otis Chang',
            role: '遊戲設計師 & 系統架構師',
            motto: '打造銳利而優雅的遊戲，讓簡單的規則改變一切。',
            works_title: '過去經歷',
            works_note: '參與過的專案，以及我在其中負責的部分。',
            contact_title: '官方網站',
            website: 'https://ulsome.com',
            intro: '',
        },
        projects: {
            title: '作品',
            description: '參與製作的上架遊戲，以及可以直接在瀏覽器裡玩的原型。',
            categories: {
                past: '過去參與',
                developing: '正在開發',
                prototype: '原型',
            },
            contribution_label: '我的工作',
            empty_category: '目前還沒有公開的紀錄。',
            status_released: '已上架',
            status_dev: '開發中',
            play: '開始玩',
            plays: '次遊玩',
            steam: 'Steam 頁面',
            android: 'Google Play',
            presskit: '媒體資料',
            games_list: buildGamesList('zh'),
        },
        blog: {
            eyebrow: 'Devlog / Notes',
            title: '開發日誌',
            description: '記錄原型的迭代過程、關卡與系統設計思考，以及獨立開發的階段筆記。',
            filter_all: '全部',
            lang_all: '全部',
            min_read: '分鐘閱讀',
            empty: '目前沒有符合篩選條件的文章。',
            back_to_blog: '← 返回日誌列表',
            written_in_zh: '本篇文章以繁體中文撰寫。',
            written_in_en: '本篇文章以英文撰寫。',
            related_project: '相關作品',
            prev_post: '← 上一篇',
            next_post: '下一篇 →',
            status_draft: '草稿',
            status_scheduled: '排程中',
            draft_banner: '草稿預覽 — 正式建置不會公開發佈此篇文章。',
            scheduled_banner: '排程文章 — 預計於此時段後自動發佈：',
        },
        private: {
            title: '私人文件',
            desc: '限定存取的文件，請用已授權的 Google 帳號登入。',
            signIn: '使用 Google 登入',
            signOut: '登出',
            denied: '此帳號不在存取名單內。',
            loading: '載入中…',
            empty: '目前沒有文件。',
            notConfigured: '尚未設定 Firebase。',
            upload: '上傳 HTML',
            uploadId: '文件 ID',
            uploadTitle: '標題',
            uploadFile: 'HTML 檔案',
            uploadDone: '已上傳。',
            back: '回到列表',
            open: '在新分頁開啟',
        },
    },
};
