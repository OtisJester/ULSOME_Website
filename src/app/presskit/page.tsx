import type { Metadata } from "next";
import { OG_IMAGE } from "@/lib/ogImage";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import PressKit from "@/components/press/PressKit";

export const metadata: Metadata = {
    title: "Press Kit",
    description:
        "ULSOME press kit: studio factsheet, logos, contact, and press kits for each game. 媒體資料：工作室基本資料、標誌、聯絡方式與各款遊戲的媒體資料。",
    alternates: { canonical: "/presskit/" },
    openGraph: {
        title: "Press Kit | ULSOME",
        url: "/presskit/",
        images: [OG_IMAGE],
    },
};

export default function PressKitPage() {
    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <SiteNav />
            <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 flex-1">
                <PressKit />
            </main>
            <SiteFooter />
        </div>
    );
}
