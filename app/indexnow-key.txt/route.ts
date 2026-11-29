import { indexNowKey } from "@/lib/indexnow";
import { requestHostname } from "@/lib/site";

/** Proves to IndexNow that this host owns the key sent with each ping. */
export async function GET() {
  const hostname = await requestHostname();
  const key = hostname ? indexNowKey(hostname) : null;
  if (!key) return new Response("Not found", { status: 404 });
  return new Response(key, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" } });
}
