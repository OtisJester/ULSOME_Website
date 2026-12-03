"use client";

import { useLanguage } from "@/lib/i18n";

interface LanguageSwitcherProps {
    /** Inline sits in the site nav; the default floats in the top-right corner. */
    inline?: boolean;
}

export default function LanguageSwitcher({ inline = false }: LanguageSwitcherProps) {
    const { locale, switchLanguage } = useLanguage();

    const position = inline ? "" : "fixed top-6 right-6 z-50";
    const pill = (active: boolean) =>
        `px-3 py-1 text-xs font-bold rounded-full transition-colors ${active
            ? "bg-primary text-black"
            : "text-white/65 hover:text-white"
        }`;

    return (
        <div className={`${position} flex gap-1 bg-black/50 backdrop-blur border border-white/10 rounded-full p-1`}>
            <button onClick={() => switchLanguage('en')} className={pill(locale === 'en')}>
                EN
            </button>
            <button onClick={() => switchLanguage('zh')} className={pill(locale === 'zh')}>
                中文
            </button>
        </div>
    );
}
