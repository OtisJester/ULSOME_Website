import type { Metadata } from "next";
import { OG_IMAGE } from "@/lib/ogImage";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Project database — games Otis Chang has worked on, including OPUS: Echo of Starsong, ARIE: Moonprayer, Super Real AI, and more.",
  openGraph: {
    title: "Projects | ULSOME",
    url: "/games",
    images: [OG_IMAGE],
  },
};

export default function GamesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
