import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllPostsMeta, getAllPostSlugs, getPostBySlug } from "@/lib/blog";
import { blogPostJsonLd, serializeJsonLd } from "@/lib/jsonLd";
import BlogPostClient from "@/components/BlogPostClient";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};

  return {
    title: post.title,
    description: post.summary || post.title,
    alternates: { canonical: `/blog/${post.slug}/` },
    openGraph: {
      title: `${post.title} | ULSOME`,
      description: post.summary || post.title,
      type: "article",
      url: `/blog/${post.slug}/`,
      publishedTime: post.date || undefined,
      tags: post.tags,
    },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  const allPosts = getAllPostsMeta();
  const index = allPosts.findIndex((p) => p.slug === slug);
  // Posts are sorted newest first
  const nextPost = index > 0 ? allPosts[index - 1] : null;
  const prevPost = index >= 0 && index < allPosts.length - 1 ? allPosts[index + 1] : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(blogPostJsonLd(post)) }}
      />
      <BlogPostClient post={post} prevPost={prevPost} nextPost={nextPost} />
    </>
  );
}
