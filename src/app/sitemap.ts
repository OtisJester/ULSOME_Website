import type { MetadataRoute } from "next";
import { getAllPostsMeta } from "@/lib/blog";
import { pressGameHref, studioPress } from "@/locales/presskit";
import { SITE_URL } from "@/lib/jsonLd";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPostsMeta({ includeUnpublished: false });
  const latestPostDate = posts[0]?.date ? new Date(`${posts[0].date}T00:00:00+08:00`) : new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: latestPostDate,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/about/`,
      lastModified: latestPostDate,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/games/`,
      lastModified: latestPostDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/blog/`,
      lastModified: latestPostDate,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/presskit/`,
      lastModified: latestPostDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  const pressKitRoutes: MetadataRoute.Sitemap = studioPress.en.games.map((game) => ({
    url: `${SITE_URL}${pressGameHref(game)}`,
    lastModified: latestPostDate,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}/`,
    lastModified: post.date ? new Date(`${post.date}T00:00:00+08:00`) : latestPostDate,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...pressKitRoutes, ...postRoutes];
}
