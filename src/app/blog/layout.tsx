import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Devlog",
  description:
    "Devlog & design notes by Otis Chang at ULSOME — prototype breakdowns, level design thoughts, and indie game development logs.",
  alternates: { canonical: "/blog/" },
  openGraph: {
    title: "Devlog | ULSOME",
    url: "/blog/",
  },
};

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
