import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

/**
 * Read-only views the owner uses to watch the newsroom: who did what (audit log), how much each person
 * wrote and published, and where. Nothing here changes data.
 */

export const ACTIVITY_KINDS = [
  { key: "berita", label: "Berita" },
  { key: "terbit", label: "Penerbitan" },
  { key: "media", label: "Media dan situs" },
  { key: "tim", label: "Tim" },
  { key: "gambar", label: "Gambar" },
  { key: "sistem", label: "Koneksi layanan" },
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]["key"];

const ACTIONS: Record<string, { label: string; kind: ActivityKind }> = {
  BLAST_CREATED: { label: "Membuat berita baru", kind: "berita" },
  BLAST_GENERATED: { label: "Meminta AI menulis berita", kind: "berita" },
  BLAST_RETRY: { label: "Mengulang penulisan AI", kind: "berita" },
  BLAST_MEDIA_CHANGED: { label: "Mengubah media tujuan berita", kind: "berita" },
  BLAST_DELETED: { label: "Menghapus berita", kind: "berita" },
  SOURCE_BRIEF_CREATED: { label: "Membuat topik berita", kind: "berita" },
  SOURCE_BRIEF_UPDATED: { label: "Mengubah topik berita", kind: "berita" },
  SOURCE_BRIEF_ARCHIVED: { label: "Mengarsipkan topik berita", kind: "berita" },
  ARTICLE_GENERATED: { label: "Draf AI selesai", kind: "berita" },
  ARTICLE_CREATED_AS_WRITTEN: { label: "Membuat berita tanpa AI", kind: "berita" },
  ARTICLE_EDITED: { label: "Mengedit isi berita", kind: "berita" },
  ARTICLE_REVISED: { label: "Merevisi berita dengan AI", kind: "berita" },
  ARTICLE_VERSION_RESTORED: { label: "Memulihkan versi berita", kind: "berita" },
  ARTICLE_APPROVED: { label: "Menyetujui berita", kind: "berita" },
  ARTICLE_REMOVED: { label: "Mencabut berita dari media", kind: "berita" },
  BLAST_EDITED: { label: "Mengedit berita", kind: "berita" },
  BLAST_EDITED_LIVE: { label: "Mengedit berita yang sudah tayang", kind: "berita" },
  BLAST_REVISED_BY_AI: { label: "Merevisi berita dengan AI", kind: "berita" },
  AI_GENERATED: { label: "Draf AI selesai", kind: "berita" },
  AI_REVISION: { label: "Merevisi berita dengan AI", kind: "berita" },
  ARTICLE_REWORKED: { label: "Mengerjakan ulang berita", kind: "berita" },
  ARTICLE_IMAGE_ASSIGNED: { label: "Memasang gambar berita", kind: "gambar" },
  SOURCE_FACT_RECORDED: { label: "Mencatat fakta sumber", kind: "berita" },
  SOURCE_FACT_REMOVED: { label: "Menghapus fakta sumber", kind: "berita" },
  SOURCE_FACT_VERIFICATION_UPDATED: { label: "Mengubah status verifikasi fakta", kind: "berita" },
  SOURCE_REFERENCE_ADDED: { label: "Menambah referensi sumber", kind: "berita" },
  SOURCE_REFERENCE_REMOVED: { label: "Menghapus referensi sumber", kind: "berita" },
  SOURCE_REFERENCE_FETCH_FAILED: { label: "Referensi sumber gagal diambil", kind: "berita" },
  WRITING_SKILL_ENABLED: { label: "Menyalakan gaya penulisan AI", kind: "media" },
  WRITING_SKILL_DISABLED: { label: "Mematikan gaya penulisan AI", kind: "media" },
  ARTICLE_PUBLISH_QUEUED: { label: "Mengantrekan penerbitan", kind: "terbit" },
  ARTICLE_SCHEDULED: { label: "Menjadwalkan penerbitan", kind: "terbit" },
  ARTICLE_PUBLISHED: { label: "Berita terbit di media", kind: "terbit" },
  ARTICLE_PUBLISH_FAILED: { label: "Berita gagal terbit", kind: "terbit" },
  ARTICLE_PUBLISH_RETRIED: { label: "Mengulang penerbitan", kind: "terbit" },
  ARTICLE_UNPUBLISHED: { label: "Menarik berita dari situs", kind: "terbit" },
  MEDIA_CREATED: { label: "Menambah media", kind: "media" },
  MEDIA_PROFILE_UPDATED: { label: "Mengubah profil atau tampilan media", kind: "media" },
  MEDIA_DELETED: { label: "Menghapus media", kind: "media" },
  MEDIA_ENABLED: { label: "Mengaktifkan media", kind: "media" },
  MEDIA_PAUSED: { label: "Menonaktifkan media", kind: "media" },
  DOMAIN_ADDED: { label: "Menambah domain", kind: "media" },
  DOMAIN_VERIFIED_MANUALLY: { label: "Mengonfirmasi domain", kind: "media" },
  DOMAIN_DISABLED: { label: "Menonaktifkan domain", kind: "media" },
  CATEGORY_CREATED: { label: "Menambah rubrik", kind: "media" },
  CATEGORY_UPDATED: { label: "Mengubah rubrik", kind: "media" },
  CATEGORY_DELETED: { label: "Menghapus rubrik", kind: "media" },
  USER_CREATED: { label: "Menambah anggota tim", kind: "tim" },
  USER_MEDIA_SET: { label: "Mengatur akses media anggota", kind: "tim" },
  USER_DISABLE: { label: "Menonaktifkan anggota", kind: "tim" },
  USER_ENABLE: { label: "Mengaktifkan anggota", kind: "tim" },
  USER_LOGIN: { label: "Masuk ke dashboard", kind: "tim" },
  ASSET_UPLOADED: { label: "Mengunggah gambar", kind: "gambar" },
  ASSET_METADATA_UPDATED: { label: "Mengubah keterangan gambar", kind: "gambar" },
  ASSET_ARCHIVED: { label: "Mengarsipkan gambar", kind: "gambar" },
  KEY_ADDED: { label: "Menambah kunci AI", kind: "sistem" },
  KEYS_BULK_ADDED: { label: "Menambah banyak kunci AI", kind: "sistem" },
  KEY_MODEL_CHANGED: { label: "Mengganti model kunci AI", kind: "sistem" },
  MODEL_CHANGED: { label: "Mengganti model AI", kind: "sistem" },
  PAID_PROVIDER_ADDED: { label: "Menambah layanan AI berbayar", kind: "sistem" },
  PAID_PROVIDER_RESET: { label: "Mengatur ulang layanan AI berbayar", kind: "sistem" },
  PAID_MODEL_CHANGED: { label: "Mengganti model AI berbayar", kind: "sistem" },
  ACTIVE_SOURCE_CHANGED: { label: "Mengganti sumber AI utama", kind: "sistem" },
  SETTINGS_CLEARED: { label: "Menghapus pengaturan AI", kind: "sistem" },
  AI_PROVIDER_CHANGED: { label: "Mengganti penyedia AI", kind: "sistem" },
  AI_ACTIVE_SOURCE_CHANGED: { label: "Mengganti sumber AI utama", kind: "sistem" },
  AI_MODEL_CHANGED: { label: "Mengganti model AI", kind: "sistem" },
  AI_KEY_ADDED: { label: "Menambah kunci AI", kind: "sistem" },
  AI_KEYS_BULK_ADDED: { label: "Menambah banyak kunci AI", kind: "sistem" },
  AI_KEY_REMOVE: { label: "Menghapus kunci AI", kind: "sistem" },
  AI_KEY_RESET: { label: "Mengaktifkan ulang kunci AI", kind: "sistem" },
  AI_KEY_PRIMARY: { label: "Menjadikan kunci AI utama", kind: "sistem" },
  AI_KEY_MODEL_CHANGED: { label: "Mengganti model kunci AI", kind: "sistem" },
  AI_PAID_PROVIDER_ADDED: { label: "Menambah layanan AI berbayar", kind: "sistem" },
  AI_PAID_PROVIDER_REMOVED: { label: "Menghapus layanan AI berbayar", kind: "sistem" },
  AI_PAID_PROVIDER_RESET: { label: "Mengatur ulang layanan AI berbayar", kind: "sistem" },
  AI_PAID_MODEL_CHANGED: { label: "Mengganti model AI berbayar", kind: "sistem" },
  AI_SETTINGS_CLEARED: { label: "Menghapus pengaturan AI", kind: "sistem" },
};

/** Plain label for an audit action; unknown actions read as a tidied version of their code. */
export function activityLabel(action: string) {
  return ACTIONS[action]?.label ?? action.toLowerCase().replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}
function actionsOfKind(kind: ActivityKind) {
  return Object.entries(ACTIONS).filter(([, v]) => v.kind === kind).map(([k]) => k);
}

export interface ActivityFilter { userId?: string; mediaSiteId?: string; kind?: string; from?: Date; to?: Date; page?: number; take?: number }
export interface ActivityItem {
  id: string; at: Date; action: string; label: string; kind: ActivityKind | null;
  actor: { id: string; name: string } | null; media: string | null;
  /** Where the owner can look closer: a berita page in the dashboard or a live article. */
  href: string | null; external: boolean; title: string | null;
}

function metaString(meta: Prisma.JsonValue, key: string) {
  return meta && typeof meta === "object" && !Array.isArray(meta) && typeof meta[key] === "string" ? (meta[key] as string) : null;
}

export async function listActivity(filter: ActivityFilter = {}) {
  const take = filter.take ?? 30;
  const page = Math.max(1, Math.min(filter.page ?? 1, 500));
  const kind = ACTIVITY_KINDS.find((k) => k.key === filter.kind)?.key;
  const where: Prisma.AuditLogWhereInput = {
    ...(filter.userId ? { actorUserId: filter.userId } : {}),
    ...(filter.mediaSiteId ? { mediaSiteId: filter.mediaSiteId } : {}),
    ...(kind ? { action: { in: actionsOfKind(kind) } } : {}),
    ...(filter.from || filter.to ? { createdAt: { ...(filter.from ? { gte: filter.from } : {}), ...(filter.to ? { lte: filter.to } : {}) } } : {}),
  };
  const [total, rows] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take,
      select: { id: true, createdAt: true, action: true, entityType: true, entityId: true, metadata: true, actor: { select: { id: true, name: true } }, mediaSite: { select: { displayName: true } } },
    }),
  ]);

  // Resolve each row to the berita it belongs to, so the owner can open it.
  const articleIds = rows.filter((r) => r.entityType === "Article").map((r) => r.entityId);
  const targetIds = rows.filter((r) => r.entityType === "PublicationTarget").map((r) => r.entityId);
  const briefIds = rows.filter((r) => r.entityType === "SourceBrief").map((r) => r.entityId);
  const [articles, targets, briefs] = await Promise.all([
    articleIds.length ? db.article.findMany({ where: { id: { in: articleIds } }, select: { id: true, title: true, sourceBriefId: true } }) : [],
    targetIds.length ? db.publicationTarget.findMany({ where: { id: { in: targetIds } }, select: { id: true, remoteUrl: true, article: { select: { title: true, sourceBriefId: true } } } }) : [],
    briefIds.length ? db.sourceBrief.findMany({ where: { id: { in: briefIds } }, select: { id: true, workingTitle: true } }) : [],
  ]);
  const articleMap = new Map(articles.map((a) => [a.id, a]));
  const targetMap = new Map(targets.map((t) => [t.id, t]));
  const briefMap = new Map(briefs.map((b) => [b.id, b]));

  const items: ActivityItem[] = rows.map((r) => {
    let href: string | null = null; let external = false; let title: string | null = null;
    if (r.entityType === "SourceBrief") { href = `/blasts/${r.entityId}`; title = briefMap.get(r.entityId)?.workingTitle ?? null; }
    else if (r.entityType === "Article") { const a = articleMap.get(r.entityId); if (a) { href = `/blasts/${a.sourceBriefId}`; title = a.title; } }
    else if (r.entityType === "PublicationTarget") {
      const t = targetMap.get(r.entityId);
      const url = t?.remoteUrl ?? metaString(r.metadata, "remoteUrl");
      if (r.action === "ARTICLE_PUBLISHED" && url) { href = url; external = true; } else if (t) href = `/blasts/${t.article.sourceBriefId}`;
      title = t?.article.title ?? null;
    }
    else if (r.entityType === "MediaSite") href = `/media?site=${r.entityId}`;
    else if (r.entityType === "User") href = `/users/${r.entityId}`;
    return { id: r.id, at: r.createdAt, action: r.action, label: activityLabel(r.action), kind: ACTIONS[r.action]?.kind ?? null, actor: r.actor, media: r.mediaSite?.displayName ?? null, href, external, title };
  });
  return { items, total, page, pages: Math.max(1, Math.ceil(total / take)) };
}

const DAY = 24 * 60 * 60 * 1000;
/** A berita, as opposed to a topic that was saved but never produced anything. */
const beritaWhere: Prisma.SourceBriefWhereInput = { archivedAt: null, OR: [{ contentMode: { not: null } }, { articles: { some: {} } }] };

export interface MemberStats {
  id: string; name: string; email: string; status: string; roles: string[]; lastLoginAt: Date | null;
  berita30: number; beritaTotal: number; links30: number; linksTotal: number; mediaCount: number; lastActivity: Date | null;
}

/** One row per account: how much they produced, how much went live, how many media they reach, when they were last active. */
export async function memberStats(userIds?: string[]): Promise<MemberStats[]> {
  const since = new Date(Date.now() - 30 * DAY);
  const userWhere = userIds ? { id: { in: userIds } } : {};
  const [users, berita30, beritaTotal, links30, linksTotal, lastActs] = await Promise.all([
    db.user.findMany({ where: userWhere, select: { id: true, name: true, email: true, status: true, lastLoginAt: true, roles: { select: { role: true } }, mediaScopes: { select: { mediaSiteId: true } } }, orderBy: { createdAt: "asc" } }),
    db.sourceBrief.groupBy({ by: ["createdById"], where: { ...beritaWhere, createdAt: { gte: since } }, _count: { _all: true } }),
    db.sourceBrief.groupBy({ by: ["createdById"], where: beritaWhere, _count: { _all: true } }),
    db.article.groupBy({ by: ["createdById"], where: { archivedAt: null, status: "PUBLISHED", publishedAt: { gte: since } }, _count: { _all: true } }),
    db.article.groupBy({ by: ["createdById"], where: { archivedAt: null, status: "PUBLISHED" }, _count: { _all: true } }),
    db.auditLog.groupBy({ by: ["actorUserId"], where: { actorUserId: { not: null } }, _max: { createdAt: true } }),
  ]);
  const count = (rows: { createdById: string; _count: { _all: number } }[]) => new Map(rows.map((r) => [r.createdById, r._count._all]));
  const [b30, bAll, l30, lAll] = [count(berita30), count(beritaTotal), count(links30), count(linksTotal)];
  const last = new Map(lastActs.map((r) => [r.actorUserId!, r._max.createdAt]));
  const totalMedia = await db.mediaSite.count({ where: { deletedAt: null } });
  return users.map((u) => {
    const roles = u.roles.map((r) => r.role as string);
    const wide = roles.includes("OWNER") || roles.includes("ADMIN");
    return {
      id: u.id, name: u.name, email: u.email, status: u.status, roles, lastLoginAt: u.lastLoginAt,
      berita30: b30.get(u.id) ?? 0, beritaTotal: bAll.get(u.id) ?? 0, links30: l30.get(u.id) ?? 0, linksTotal: lAll.get(u.id) ?? 0,
      mediaCount: wide ? totalMedia : u.mediaScopes.length, lastActivity: last.get(u.id) ?? null,
    };
  });
}

/** Network-wide numbers for the owner's home screen. */
export async function ownerOverview() {
  const since30 = new Date(Date.now() - 30 * DAY);
  const since7 = new Date(Date.now() - 7 * DAY);
  const since14 = new Date(Date.now() - 13 * DAY); since14.setHours(0, 0, 0, 0);
  const [members, activeMembers, active7, berita30, links30, failed, mediaLive, mediaTotal, perMediaRows, publishedRows] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { status: "ACTIVE" } }),
    db.user.count({ where: { lastLoginAt: { gte: since7 } } }),
    db.sourceBrief.count({ where: { ...beritaWhere, createdAt: { gte: since30 } } }),
    db.publicationTarget.count({ where: { status: "PUBLISHED", publishedAt: { gte: since30 } } }),
    db.publicationTarget.count({ where: { status: "FAILED", article: { archivedAt: null } } }),
    db.mediaSite.count({ where: { deletedAt: null, status: "ACTIVE", domains: { some: { isActive: true, verificationStatus: "VERIFIED" } } } }),
    db.mediaSite.count({ where: { deletedAt: null } }),
    db.publicationTarget.groupBy({ by: ["mediaSiteId"], where: { status: "PUBLISHED", publishedAt: { gte: since30 } }, _count: { _all: true } }),
    db.publicationTarget.findMany({ where: { status: "PUBLISHED", publishedAt: { gte: since14 } }, select: { publishedAt: true }, take: 10000 }),
  ]);
  const names = new Map((await db.mediaSite.findMany({ where: { id: { in: perMediaRows.map((r) => r.mediaSiteId) } }, select: { id: true, displayName: true } })).map((m) => [m.id, m.displayName]));
  const perMedia = perMediaRows.map((r) => ({ label: names.get(r.mediaSiteId) ?? "Media", value: r._count._all })).sort((a, b) => b.value - a.value);
  const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const perDay = new Map<string, number>();
  for (let i = 13; i >= 0; i--) perDay.set(dayKey(new Date(Date.now() - i * DAY)), 0);
  for (const r of publishedRows) { const k = r.publishedAt ? dayKey(r.publishedAt) : null; if (k && perDay.has(k)) perDay.set(k, (perDay.get(k) ?? 0) + 1); }
  return {
    members, activeMembers, active7, berita30, links30, failed, mediaLive, mediaTotal, perMedia,
    publishedPerDay: [...perDay].map(([date, count]) => ({ date, count })),
  };
}

/** The media a member's berita went to, with how many links went live on each. */
export async function memberMediaReach(userId: string) {
  const rows = await db.article.groupBy({ by: ["mediaSiteId"], where: { createdById: userId, archivedAt: null, status: "PUBLISHED" }, _count: { _all: true } });
  const names = new Map((await db.mediaSite.findMany({ where: { id: { in: rows.map((r) => r.mediaSiteId) } }, select: { id: true, displayName: true } })).map((m) => [m.id, m.displayName]));
  return rows.map((r) => ({ label: names.get(r.mediaSiteId) ?? "Media", value: r._count._all })).sort((a, b) => b.value - a.value);
}
