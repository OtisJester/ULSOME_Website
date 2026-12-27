import fs from "fs";
import path from "path";
import matter from "gray-matter";

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

function normalizeDate(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "string") return value.trim();
  return "";
}

function parsePublishTimestamp(raw) {
  if (!raw) return null;
  const candidate = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00+08:00` : raw;
  const ms = Date.parse(candidate);
  return Number.isNaN(ms) ? null : ms;
}

if (!fs.existsSync(BLOG_DIR)) {
  console.log("No content/blog directory found.");
  process.exit(0);
}

const files = fs
  .readdirSync(BLOG_DIR)
  .filter((f) => f.endsWith(".md") && !f.startsWith("_") && f.toLowerCase() !== "readme.md");

const now = Date.now();
const rows = files
  .map((file) => {
    const slug = file.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(BLOG_DIR, file), "utf8");
    const { data } = matter(raw);
    const draft = Boolean(data.draft);
    const date = normalizeDate(data.date);
    const publishAt = normalizeDate(data.publishAt);
    const target = publishAt || date;
    const ts = parsePublishTimestamp(target);
    let status = "published";
    if (draft) status = "draft";
    else if (ts !== null && ts > now) status = "scheduled";

    return {
      status,
      date: target || "-",
      lang: data.lang === "en" ? "en" : "zh",
      slug,
      title: typeof data.title === "string" && data.title.trim() ? data.title.trim() : slug,
    };
  })
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

const order = { draft: 0, scheduled: 1, published: 2 };
rows.sort((a, b) => order[a.status] - order[b.status] || (a.date < b.date ? 1 : -1));

const counts = {
  published: rows.filter((r) => r.status === "published").length,
  scheduled: rows.filter((r) => r.status === "scheduled").length,
  draft: rows.filter((r) => r.status === "draft").length,
};

console.log(
  `\nULSOME Blog Status — ${counts.published} published, ${counts.scheduled} scheduled, ${counts.draft} draft\n`
);

const label = {
  published: "LIVE     ",
  scheduled: "SCHEDULED",
  draft: "DRAFT    ",
};

for (const row of rows) {
  console.log(`${label[row.status]}  ${row.date.padEnd(25)}  [${row.lang}]  ${row.slug} — ${row.title}`);
}
console.log("");
