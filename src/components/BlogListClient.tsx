"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import type { BlogPostMeta } from "@/lib/blog";
import type { Locale } from "@/locales/dictionary";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";

interface BlogListClientProps {
  posts: BlogPostMeta[];
  tags: string[];
}

export default function BlogListClient({ posts, tags }: BlogListClientProps) {
  const { t } = useLanguage();
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState<"all" | Locale>("all");

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (selectedTag && !post.tags.includes(selectedTag)) return false;
      if (selectedLang !== "all" && post.lang !== selectedLang) return false;
      return true;
    });
  }, [posts, selectedTag, selectedLang]);

  return (
    <div className="min-h-screen flex flex-col bg-hex-pattern">
      <SiteNav />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-16">
        <header className="mb-10">
          <p className="font-mono text-xs tracking-widest uppercase text-primary mb-2">
            {t.blog.eyebrow}
          </p>
          <h1 className="font-heading font-black text-white text-4xl sm:text-5xl leading-tight">
            {t.blog.title}
          </h1>
          <p className="mt-3 text-white/75 text-base sm:text-lg leading-relaxed max-w-2xl">
            {t.blog.description}
          </p>
        </header>

        {/* Filters */}
        {(tags.length > 0 || posts.some((p) => p.lang === "en") && posts.some((p) => p.lang === "zh")) && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className={`px-3 py-1 rounded text-xs font-mono transition-colors cursor-pointer ${
                  selectedTag === null
                    ? "bg-primary text-black font-bold"
                    : "border border-white/15 text-white/70 hover:text-white hover:border-white/40"
                }`}
              >
                {t.blog.filter_all}
              </button>
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  className={`px-3 py-1 rounded text-xs font-mono transition-colors cursor-pointer ${
                    selectedTag === tag
                      ? "bg-primary text-black font-bold"
                      : "border border-white/15 text-white/70 hover:text-white hover:border-white/40"
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs font-mono">
              {(["all", "zh", "en"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setSelectedLang(lang)}
                  className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                    selectedLang === lang
                      ? "bg-white/15 text-white font-bold"
                      : "text-white/55 hover:text-white"
                  }`}
                >
                  {lang === "all" ? t.blog.lang_all : lang === "zh" ? "中文" : "EN"}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Post List */}
        {filteredPosts.length === 0 ? (
          <div className="py-16 text-center rounded-xl border border-white/10 bg-[#0f141c]/60">
            <p className="text-white/60">{t.blog.empty}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPosts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}/`}
                className="group block rounded-xl border border-white/10 bg-[#0d1219]/80 p-6 hover:border-primary/60 transition-colors"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-white/55 mb-2">
                  <time dateTime={post.date}>{post.date}</time>
                  <span>·</span>
                  <span>{post.readingTime} {t.blog.min_read}</span>
                  <span>·</span>
                  <span className="uppercase text-primary/90">
                    {post.lang === "zh" ? "中文" : "EN"}
                  </span>
                  {post.status === "draft" && (
                    <span className="px-2 py-0.5 rounded border border-amber-400/40 bg-amber-400/10 text-amber-300">
                      {t.blog.status_draft}
                    </span>
                  )}
                  {post.status === "scheduled" && (
                    <span className="px-2 py-0.5 rounded border border-sky-400/40 bg-sky-400/10 text-sky-300">
                      {t.blog.status_scheduled} · {post.publishAt ?? post.date}
                    </span>
                  )}
                </div>

                <h2 className="font-heading font-bold text-xl sm:text-2xl text-white group-hover:text-primary transition-colors">
                  {post.title}
                </h2>

                {post.summary && (
                  <p className="mt-2 text-sm sm:text-base text-white/70 leading-relaxed">
                    {post.summary}
                  </p>
                )}

                {post.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded bg-white/5 text-white/60 text-xs font-mono"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
