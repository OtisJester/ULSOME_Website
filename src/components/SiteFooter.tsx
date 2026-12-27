import Link from "next/link";

export default function SiteFooter() {
    return (
        <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 text-sm text-white/50 flex flex-wrap items-center justify-between gap-3">
            <span>&copy; {new Date().getFullYear()} ULSOME · Otis Chang</span>
            <Link href="/about/#press" className="hover:text-primary transition-colors">
                Press Kit
            </Link>
        </footer>
    );
}
