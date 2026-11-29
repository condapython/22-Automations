import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";

/**
 * Blog posts live as Markdown files in /content/blog/<slug>.md.
 * Each file starts with a simple front-matter block:
 *
 * ---
 * title: Full article title (H1, phrased as the question it answers)
 * seoTitle: Shorter <title> tag, under 60 characters (optional)
 * description: Meta description, under 160 characters
 * date: YYYY-MM-DD
 * updated: YYYY-MM-DD (optional)
 * keywords: comma, separated, keywords
 * about: comma, separated, entities (used in Article schema)
 * ---
 */

export const SITE_URL = "https://22automations.com";
const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export type BlogPostMeta = {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  date: string;
  updated: string;
  keywords: string[];
  about: string[];
};

export type BlogPost = BlogPostMeta & { html: string };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parseFrontMatter(raw: string): { data: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    throw new Error("Blog post is missing its front-matter block");
  }
  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (key) data[key] = value;
  }
  return { data, body: match[2] };
}

function splitList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function readPostFile(slug: string): { meta: BlogPostMeta; body: string } {
  const raw = fs.readFileSync(path.join(BLOG_DIR, `${slug}.md`), "utf8");
  const { data, body } = parseFrontMatter(raw);
  for (const required of ["title", "description", "date"]) {
    if (!data[required]) {
      throw new Error(`Blog post "${slug}" is missing "${required}" in its front matter`);
    }
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
    throw new Error(`Blog post "${slug}" has an invalid date: ${data.date}`);
  }
  return {
    meta: {
      slug,
      title: data.title,
      seoTitle: data.seoTitle || data.title,
      description: data.description,
      date: data.date,
      updated: data.updated || data.date,
      keywords: splitList(data.keywords),
      about: splitList(data.about),
    },
    body,
  };
}

export function getPostSlugs(): string[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((file) => file.endsWith(".md"))
    .map((file) => file.replace(/\.md$/, ""))
    .filter((slug) => SLUG_PATTERN.test(slug));
}

export function getAllPosts(): BlogPostMeta[] {
  return getPostSlugs()
    .map((slug) => readPostFile(slug).meta)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function getPost(slug: string): BlogPost | null {
  if (!SLUG_PATTERN.test(slug) || !getPostSlugs().includes(slug)) return null;
  const { meta, body } = readPostFile(slug);
  const html = marked.parse(body, { async: false, gfm: true }) as string;
  return { ...meta, html };
}

export function formatPostDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
