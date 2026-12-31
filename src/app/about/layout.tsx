import type { Metadata } from "next";
import { OG_IMAGE } from "@/lib/ogImage";

export const metadata: Metadata = {
  title: "About — Otis Chang",
  description:
    "Otis Chang — game designer & systems architect at ULSOME. Digital business card with contact info and QR code.",
  alternates: { canonical: "/about/" },
  openGraph: {
    title: "About — Otis Chang | ULSOME",
    url: "/about/",
    images: [OG_IMAGE],
  },
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
