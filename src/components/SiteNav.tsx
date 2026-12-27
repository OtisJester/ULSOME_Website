"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/lib/i18n";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function SiteNav() {
    const { t } = useLanguage();
    const pathname = usePathname() ?? "/";

    const links = [
        { href: "/games/", label: t.nav.games },
        { href: "/blog/", label: t.nav.blog },
        { href: "/about/", label: t.nav.about },
    ];

    return (
        <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2.5 text-white hover:text-primary transition-colors">
                <Logo variant="icon" className="w-7 h-8 text-primary" />
                <span className="font-heading font-bold text-xl tracking-[0.04em]">ULSOME</span>
            </Link>

            <nav className="flex items-center gap-4 sm:gap-6 text-sm">
                {links.map((link) => {
                    // Press kit pages sit under About in the site's structure.
                    const active = pathname.startsWith(link.href.replace(/\/$/, ""))
                        || (link.href === "/about/" && pathname.startsWith("/presskit"));
                    return (
                        <Link
                            key={link.href}
                            href={link.href}
                            aria-current={active ? "page" : undefined}
                            className={active ? "text-primary font-bold" : "text-white/75 hover:text-white transition-colors"}
                        >
                            {link.label}
                        </Link>
                    );
                })}
                <LanguageSwitcher inline />
            </nav>
        </header>
    );
}
