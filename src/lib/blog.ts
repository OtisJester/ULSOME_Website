import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkHtml from "remark-html";
import type { Locale } from "@/locales/dictionary";

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export type BlogPostStatus = "published" | "scheduled" | "draft";

export interface BlogPostMeta {
  slug: string;
  title: string;
  date: string;
  publishAt?: string;
  status: BlogPostStatus;
  summary: string;
  lang: Locale;
  tags: string[];
  readingTime: number;
  relatedGame?: string;
}

export interface BlogPost extends BlogPostMeta {
  contentHtml: string;
}

export function shouldIncludeUnpublished(): boolean {
  return process.env.NODE_ENV === "development" || process.env.INCLUDE_DRAFTS === "true";
}

function estimateReadingTime(text: string): number {
  const cjkChars = (text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
  const withoutCjk = text.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, " ");
  const latinWords = withoutCjk.split(/\s+/).filter(Boolean).length;
  const minutes = cjkChars / 400 + latinWords / 200;
  return Math.max(1, Math.ceil(minutes));
}

function getMarkdownFiles(): string[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((file) => {
      if (!file.endsWith(".md")) return false;
      if (file.startsWith("_")) return false;
      if (file.toLowerCase() === "readme.md") return false;
      return true;
    });
}

function normalizeDate(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "string") {
    return value.trim();
  }
  return "";
}

/**
 * Parse a publish timestamp. Date-only strings (YYYY-MM-DD) are interpreted
 * as 00:00:00 in Asia/Taipei (UTC+8).
 */
function parsePublishTimestamp(raw: string): number | null {
  if (!raw) return null;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/;
  const candidate = dateOnly.test(raw) ? `${raw}T00:00:00+08:00` : raw;
  const ms = Date.parse(candidate);
  return Number.isNaN(ms) ? null : ms;
}

function computeStatus(draft: boolean, publishAt: string | undefined, date: string): BlogPostStatus {
  if (draft) return "draft";
  const target = publishAt || date;
  const ts = parsePublishTimestamp(target);
  if (ts !== null && ts > Date.now()) {
    return "scheduled";
  }
  return "published";
}

function parsePostFile(fileName: string): {
  meta: BlogPostMeta;
  content: string;
} {
  const slug = fileName.replace(/\.md$/, "");
  const fullPath = path.join(BLOG_DIR, fileName);
  const raw = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(raw);

  const lang: Locale = data.lang === "en" ? "en" : "zh";
  const tags = Array.isArray(data.tags)
    ? data.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];

  const date = normalizeDate(data.date);
  const publishAtRaw = normalizeDate(data.publishAt);
  const publishAt = publishAtRaw || undefined;
  const draft = Boolean(data.draft);
  const status = computeStatus(draft, publishAt, date);

  return {
    content,
    meta: {
      slug,
      title: typeof data.title === "string" && data.title.trim() ? data.title.trim() : slug,
      date,
      ...(publishAt ? { publishAt } : {}),
      status,
      summary: typeof data.summary === "string" ? data.summary.trim() : "",
      lang,
      tags,
      readingTime: estimateReadingTime(content),
      ...(typeof data.relatedGame === "string" && data.relatedGame.trim()
        ? { relatedGame: data.relatedGame.trim() }
        : {}),
    },
  };
}

export function getAllPostsMeta(options?: { includeUnpublished?: boolean }): BlogPostMeta[] {
  const includeUnpublished = options?.includeUnpublished ?? shouldIncludeUnpublished();

  return getMarkdownFiles()
    .map(parsePostFile)
    .filter((post) => includeUnpublished || post.meta.status === "published")
    .map((post) => post.meta)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function getAllPostSlugs(options?: { includeUnpublished?: boolean }): string[] {
  return getAllPostsMeta(options).map((post) => post.slug);
}

export async function getPostBySlug(
  slug: string,
  options?: { includeUnpublished?: boolean }
): Promise<BlogPost | null> {
  const includeUnpublished = options?.includeUnpublished ?? shouldIncludeUnpublished();
  const fileName = `${slug}.md`;
  const fullPath = path.join(BLOG_DIR, fileName);
  if (!fs.existsSync(fullPath)) return null;

  const parsed = parsePostFile(fileName);
  if (!includeUnpublished && parsed.meta.status !== "published") return null;

  const processed = await remark()
    .use(remarkGfm)
    .use(remarkHtml)
    .process(parsed.content);

  return {
    ...parsed.meta,
    contentHtml: processed.toString(),
  };
}

export function getAllTags(posts: BlogPostMeta[]): string[] {
  const set = new Set<string>();
  for (const post of posts) {
    for (const tag of post.tags) {
      set.add(tag);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
