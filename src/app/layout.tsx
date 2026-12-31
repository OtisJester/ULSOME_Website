import type { Metadata } from "next";
import { OG_IMAGE } from "@/lib/ogImage";
import { serializeJsonLd, siteGraphJsonLd } from "@/lib/jsonLd";
import { Playfair_Display, Space_Mono, Inter, Noto_Serif_TC, Noto_Sans_TC } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

// CJK faces: no subsets to preload; Google serves them in unicode-range chunks.
const notoSerifTC = Noto_Serif_TC({
  weight: ["700", "900"],
  variable: "--font-serif-tc",
  display: "swap",
  preload: false,
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoSansTC = Noto_Sans_TC({
  weight: ["400", "500", "700"],
  variable: "--font-sans-tc",
  display: "swap",
  preload: false,
});

const spaceMono = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-space-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ulsome.com"),
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "/rss.xml",
    },
  },
  title: {
    default: "ULSOME | Precision & Awe",
    template: "%s | ULSOME",
  },
  description:
    "ULSOME — indie game development by Otis Chang, focused on elegant rules and deep reflection. 專注於極簡規則與深度思考的獨立遊戲開發。",
  openGraph: {
    siteName: "ULSOME",
    type: "website",
    url: "/",
    title: "ULSOME | Precision & Awe",
    description:
      "Indie game development focused on elegant rules and deep reflection.",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    images: [OG_IMAGE.url],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Pre-rendered content defaults to zh; LanguageProvider updates lang on switch.
    <html lang="zh-Hant" className="dark">
      <body
        className={`${playfair.variable} ${notoSerifTC.variable} ${inter.variable} ${notoSansTC.variable} ${spaceMono.variable} antialiased bg-background text-foreground font-sans`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteGraphJsonLd()) }}
        />
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
