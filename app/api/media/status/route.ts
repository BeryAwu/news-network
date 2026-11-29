import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireMediaAccess, requireRole, requireSameOrigin } from "@/lib/auth";
import { jsonError } from "@/lib/http";

const input = z.object({ mediaSiteId: z.string().min(1), active: z.boolean() });

/**
 * Turns a media on or off. Off (PAUSED) takes its site offline and removes it from every member's
 * "pilih media" list right away; on (ACTIVE) brings both back. History and articles stay untouched.
 */
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const user = await requireRole("OWNER", "ADMIN");
    const body = input.parse(await request.json());
    await requireMediaAccess(user.id, body.mediaSiteId);
    const site = await db.mediaSite.findFirst({ where: { id: body.mediaSiteId, deletedAt: null }, select: { id: true } });
    if (!site) return Response.json({ error: "Media tidak ditemukan." }, { status: 404 });
    const updated = await db.mediaSite.update({ where: { id: site.id }, data: { status: body.active ? "ACTIVE" : "PAUSED" }, select: { id: true, status: true } });
    await audit(user.id, body.active ? "MEDIA_ENABLED" : "MEDIA_PAUSED", "MediaSite", site.id, site.id);
    return Response.json(updated);
  } catch (e) { return jsonError(e); }
}
