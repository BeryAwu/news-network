import { db } from "@/lib/db";
import { publishedSnapshotSchema, requestOrigin, resolveSite, xmlEscape } from "@/lib/site";

/** Google News sitemap: only stories from the last 48 hours, at most 1000, as Google News requires. */
export async function GET() {
  const site = await resolveSite();
  const origin = await requestOrigin();
  const since = new Date(Date.now() - 48 * 60 * 60 * 1000);
  const targets = await db.publicationTarget.findMany({
    where: { domainId: site.domainId, mediaSiteId: site.media.id, status: "PUBLISHED", publishedAt: { gte: since }, article: { archivedAt: null, status: "PUBLISHED" } },
    orderBy: { publishedAt: "desc" }, take: 1000, select: { publishedAt: true, approvedSnapshot: true },
  });
  const language = site.media.defaultLocale.split("-")[0]!.toLowerCase();
  const urls = targets.flatMap((t) => {
    const s = publishedSnapshotSchema.safeParse(t.approvedSnapshot);
    if (!s.success || !t.publishedAt) return [];
    return [`<url><loc>${xmlEscape(`${origin}/articles/${s.data.slug}`)}</loc><news:news><news:publication><news:name>${xmlEscape(site.media.displayName)}</news:name><news:language>${xmlEscape(language)}</news:language></news:publication><news:publication_date>${t.publishedAt.toISOString()}</news:publication_date><news:title>${xmlEscape(s.data.title)}</news:title></news:news></url>`];
  });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${urls.join("")}</urlset>`, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
