import type { Metadata } from "next";
import { formaSetbackJsonLd, serializeJsonLd } from "@/lib/jsonLd";

export const metadata: Metadata = {
  title: "Forma Setback — Press Kit",
  description:
    "Press kit for Forma Setback (逆時筆記), a 2D time-rewind puzzle platformer drawn in an engineering notebook. Fact sheet, trailers, gameplay GIFs, screenshots and key art.",
  alternates: { canonical: "/presskit/forma-setback/" },
  openGraph: {
    title: "Forma Setback — Press Kit | ULSOME",
    url: "/presskit/forma-setback/",
    images: ["/presskit/forma-setback/keyart/thumb/forma_setback_keyart_1232x706_en.jpg"],
  },
};

export default function PressKitLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(formaSetbackJsonLd()) }}
      />
      {children}
    </>
  );
}
