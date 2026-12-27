import Link from "next/link";
import { SampleBadge } from "./shared";

interface KitCardProps {
    href: string;
    title: string;
    tagline?: string;
    /** Cover image URL (game key art). */
    cover?: string;
    /** Logo shown on a light panel instead of a cover image (studio kit). */
    logo?: string;
    label: string;
    badge?: string;
    id?: string;
}

/** A card that links to one press kit page: the studio's or a game's. */
export default function KitCard({ href, title, tagline, cover, logo, label, badge, id }: KitCardProps) {
    return (
        <Link
            id={id}
            href={href}
            className="group scroll-mt-8 flex flex-col rounded-xl border border-white/10 bg-white/[0.03] overflow-hidden hover:border-primary/60 transition-colors"
        >
            <div className={`relative aspect-[460/215] overflow-hidden ${logo ? "bg-[#eef1f4]" : "bg-black/40"}`}>
                {cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                )}
                {logo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logo} alt="" className="absolute inset-0 m-auto h-3/5 w-auto object-contain transition-transform duration-500 group-hover:scale-[1.05]" />
                )}
                {badge && <div className="absolute top-3 left-3"><SampleBadge>{badge}</SampleBadge></div>}
            </div>
            <div className="flex flex-1 flex-col gap-1 p-5">
                <h3 className="font-heading font-bold text-xl text-white">{title}</h3>
                {tagline && <p className="text-white/75 text-sm">{tagline}</p>}
                <span className="mt-auto pt-3 text-sm font-bold text-primary group-hover:text-white transition-colors">{label}</span>
            </div>
        </Link>
    );
}
