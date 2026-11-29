import type { MetadataRoute } from "next";
import { getAllPosts, SITE_URL } from "@/lib/blog";

export const dynamic = "force-static";

const STATIC_PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/products/sensing-unit/", priority: 0.9 },
  { path: "/products/", priority: 0.8 },
  { path: "/portfolio/", priority: 0.7 },
  { path: "/about/", priority: 0.6 },
  { path: "/contact/", priority: 0.6 },
  { path: "/blog/", priority: 0.8 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();
  const latestPost = posts[0]?.updated;

  const pages: MetadataRoute.Sitemap = STATIC_PAGES.map(({ path, priority }) => ({
    url: `${SITE_URL}${path}`,
    priority,
    ...(path === "/blog/" && latestPost ? { lastModified: latestPost } : {}),
  }));

  const articles: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}/`,
    lastModified: post.updated,
    priority: 0.7,
  }));

  return [...pages, ...articles];
}
