import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EmptyState, PageHeading } from "@/components/ui";
import ActivityFeed from "@/components/activity-feed";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { ACTIVITY_KINDS, listActivity } from "@/lib/owner-monitor";
import "@/app/css/owner.css";

export const dynamic = "force-dynamic";

type Query = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
/** A yyyy-mm-dd day in Jakarta time; `end` gives the last moment of that day. */
function day(value: string, end = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const d = new Date(`${value}T${end ? "23:59:59.999" : "00:00:00"}+07:00`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export default async function ActivityPage({ searchParams }: { searchParams: Promise<Query> }) {
  await requireRole("OWNER");
  const q = await searchParams;
  const filter = { user: one(q.user), media: one(q.media), kind: one(q.kind), from: one(q.from), to: one(q.to) };
  const page = Math.max(1, Number.parseInt(one(q.page), 10) || 1);
  const [users, media, data] = await Promise.all([
    db.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.mediaSite.findMany({ where: { deletedAt: null }, select: { id: true, displayName: true }, orderBy: { displayName: "asc" } }),
    listActivity({ userId: filter.user || undefined, mediaSiteId: filter.media || undefined, kind: filter.kind || undefined, from: day(filter.from), to: day(filter.to, true), page }),
  ]);
  const filtered = Object.values(filter).some(Boolean);
  const href = (p: number) => {
    const params = new URLSearchParams(Object.entries(filter).filter(([, v]) => v));
    if (p > 1) params.set("page", String(p));
    const s = params.toString();
    return s ? `/activity?${s}` : "/activity";
  };

  return <>
    <PageHeading title="Aktivitas pengguna" subtitle="Semua yang dikerjakan tim: berita yang dibuat dan diblast, media tujuan, penerbitan, perubahan media, dan siapa yang masuk." />

    <form className="card ow-filter" method="get" action="/activity" aria-label="Saring aktivitas">
      <label>Pengguna
        <select name="user" defaultValue={filter.user}><option value="">Semua pengguna</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
      </label>
      <label>Media
        <select name="media" defaultValue={filter.media}><option value="">Semua media</option>{media.map((m) => <option key={m.id} value={m.id}>{m.displayName}</option>)}</select>
      </label>
      <label>Jenis
        <select name="kind" defaultValue={filter.kind}><option value="">Semua jenis</option>{ACTIVITY_KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}</select>
      </label>
      <label>Dari<input type="date" name="from" defaultValue={filter.from} /></label>
      <label>Sampai<input type="date" name="to" defaultValue={filter.to} /></label>
      <button className="btn btn-primary" type="submit">Terapkan</button>
      {filtered && <Link className="btn" href="/activity">Hapus filter</Link>}
    </form>

    <section className="card stack" aria-labelledby="riwayat">
      <div className="row-between">
        <h2 id="riwayat">Riwayat</h2>
        <span className="muted num">{new Intl.NumberFormat("id-ID").format(data.total)} aktivitas</span>
      </div>
      {data.items.length === 0
        ? <EmptyState title={filtered ? "Tidak ada aktivitas yang cocok" : "Belum ada aktivitas"} detail={filtered ? "Longgarkan filter, misalnya pilih semua jenis atau perluas tanggalnya." : "Setiap kali anggota tim membuat, menerbitkan, atau mengubah sesuatu, catatannya muncul di sini."} />
        : <ActivityFeed items={data.items} />}
      {data.pages > 1 && (
        <nav className="ow-pager" aria-label="Halaman riwayat">
          {data.page > 1 ? <Link className="btn btn-sm" href={href(data.page - 1)}><ChevronLeft size={16} aria-hidden="true" />Lebih baru</Link> : <span />}
          <span className="muted num">Halaman {data.page} dari {data.pages}</span>
          {data.page < data.pages ? <Link className="btn btn-sm" href={href(data.page + 1)}>Lebih lama<ChevronRight size={16} aria-hidden="true" /></Link> : <span />}
        </nav>
      )}
    </section>
  </>;
}
