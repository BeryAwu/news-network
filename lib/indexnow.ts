import { createHmac } from "node:crypto";

/**
 * IndexNow tells Bing, Yandex, Seznam and Naver (and through Bing, ChatGPT and Copilot search) that a URL is new,
 * so they crawl it within minutes instead of waiting for the sitemap. Google does not take part; it reads the sitemaps.
 * Each host gets its own key, derived from SESSION_SECRET, and serves it at /indexnow-key.txt as the protocol requires.
 */
export function indexNowKey(hostname: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  return createHmac("sha256", secret).update(`indexnow:${hostname}`).digest("hex").slice(0, 32);
}

/** Never throws and gives up after 5 seconds: a slow search engine must not fail or delay publishing. */
export async function pingIndexNow(hostname: string, urls: string[]) {
  if (process.env.NODE_ENV !== "production" || process.env.INDEXNOW_DISABLED === "true" || urls.length === 0) return;
  const key = indexNowKey(hostname);
  if (!key) return;
  try {
    await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: hostname, key, keyLocation: `https://${hostname}/indexnow-key.txt`, urlList: urls }),
      signal: AbortSignal.timeout(5000),
    });
  } catch { /* the sitemap still announces the story */ }
}
