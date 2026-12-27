"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import type { BlogPost, BlogPostMeta } from "@/lib/blog";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";

interface BlogPostClientProps {
  post: BlogPost;
  prevPost: BlogPostMeta | null;
  nextPost: BlogPostMeta | null;
}

export default function BlogPostClient({
  post,
  prevPost,
  nextPost,
}: BlogPostClientProps) {
  const { locale, t } = useLanguage();

  const relatedGame = post.relatedGame
    ? t.projects.games_list.find((g) => g.id === post.relatedGame)
    : undefined;

  const relatedWebLink = relatedGame?.links.find((l) => l.platform === "web")?.url;
  const relatedSteamLink = relatedGame?.links.find((l) => l.platform === "steam")?.url;
  const relatedHref = relatedWebLink ?? relatedSteamLink ?? "/games/";
  const relatedIsExternal = Boolean(relatedSteamLink && !relatedWebLink);

  return (
    <div className="min-h-screen flex flex-col bg-hex-pattern">
      <SiteNav />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-20">
        <Link
          href="/blog/"
          className="inline-flex items-center gap-1.5 text-sm font-mono text-white/60 hover:text-primary transition-colors mb-8"
        >
          {t.blog.back_to_blog}
        </Link>

        <article>
          <header className="mb-8 pb-8 border-b border-white/10">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-white/55 mb-3">
              <time dateTime={post.date}>{post.date}</time>
              <span>·</span>
              <span>{post.readingTime} {t.blog.min_read}</span>
              <span>·</span>
              <span className="uppercase text-primary/90">
                {post.lang === "zh" ? "中文" : "EN"}
              </span>
            </div>

            <h1 className="font-heading font-black text-white text-3xl sm:text-4xl lg:text-[2.6rem] leading-[1.2]">
              {post.title}
            </h1>

            {post.summary && (
              <p className="mt-4 text-white/75 text-base sm:text-lg leading-relaxed">
                {post.summary}
              </p>
            )}

            {post.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-0.5 rounded bg-white/5 border border-white/10 text-white/65 text-xs font-mono"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {post.status === "draft" && (
              <p className="mt-5 px-4 py-2.5 rounded-lg border border-amber-400/35 bg-amber-400/10 text-sm text-amber-200">
                {t.blog.draft_banner}
              </p>
            )}

            {post.status === "scheduled" && (
              <p className="mt-5 px-4 py-2.5 rounded-lg border border-sky-400/35 bg-sky-400/10 text-sm text-sky-200">
                {t.blog.scheduled_banner} <span className="font-mono">{post.publishAt ?? post.date}</span>
              </p>
            )}

            {post.lang !== locale && (
              <p className="mt-5 px-4 py-2.5 rounded-lg border border-primary/25 bg-primary/5 text-sm text-white/75">
                {post.lang === "zh" ? t.blog.written_in_zh : t.blog.written_in_en}
              </p>
            )}
          </header>

          <div
            className="prose prose-invert prose-base sm:prose-lg max-w-none prose-headings:font-heading prose-headings:text-white prose-p:text-white/85 prose-p:leading-relaxed prose-li:text-white/85 prose-strong:text-white prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-code:text-primary prose-code:bg-white/5 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none prose-pre:bg-[#0d1117] prose-pre:border prose-pre:border-white/10 prose-blockquote:border-primary/60 prose-blockquote:text-white/75 prose-hr:border-white/10"
            dangerouslySetInnerHTML={{ __html: post.contentHtml }}
          />
        </article>

        {/* Related game card */}
        {relatedGame && (
          <section className="mt-12 pt-8 border-t border-white/10">
            <p className="font-mono text-xs uppercase tracking-widest text-primary mb-3">
              {t.blog.related_project}
            </p>
            <a
              href={relatedHref}
              target={relatedIsExternal ? "_blank" : undefined}
              rel={relatedIsExternal ? "noopener noreferrer" : undefined}
              className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0d1219]/80 p-5 hover:border-primary/60 transition-colors"
            >
              <div>
                <h2 className="font-heading font-bold text-xl text-white group-hover:text-primary transition-colors">
                  {relatedGame.title}
                </h2>
                <p className="mt-1 text-sm text-white/65 line-clamp-2">
                  {relatedGame.description}
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center px-4 py-2 rounded-lg bg-primary text-black text-sm font-bold group-hover:bg-white transition-colors">
                {relatedWebLink
                  ? t.projects.play
                  : relatedSteamLink
                  ? t.projects.steam
                  : t.home.cta_projects}
              </span>
            </a>
          </section>
        )}

        {/* Prev / Next navigation */}
        {(prevPost || nextPost) && (
          <nav
            aria-label="Post navigation"
            className="mt-12 pt-8 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            {prevPost ? (
              <Link
                href={`/blog/${prevPost.slug}/`}
                className="group rounded-lg border border-white/10 p-4 hover:border-primary/50 transition-colors"
              >
                <span className="block font-mono text-xs text-white/50 mb-1">
                  {t.blog.prev_post}
                </span>
                <span className="font-heading font-bold text-white group-hover:text-primary transition-colors">
                  {prevPost.title}
                </span>
              </Link>
            ) : (
              <div />
            )}

            {nextPost && (
              <Link
                href={`/blog/${nextPost.slug}/`}
                className="group rounded-lg border border-white/10 p-4 sm:text-right hover:border-primary/50 transition-colors"
              >
                <span className="block font-mono text-xs text-white/50 mb-1">
                  {t.blog.next_post}
                </span>
                <span className="font-heading font-bold text-white group-hover:text-primary transition-colors">
                  {nextPost.title}
                </span>
              </Link>
            )}
          </nav>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
