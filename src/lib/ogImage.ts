// Default social share image (built by scripts/build-og-image.py).
// A page that sets its own `openGraph` replaces the root one entirely in
// Next.js, so every such page must list `images` again: spread this in.
export const OG_IMAGE = {
    url: "/images/og-ulsome.png",
    width: 1200,
    height: 630,
    alt: "ULSOME",
};
