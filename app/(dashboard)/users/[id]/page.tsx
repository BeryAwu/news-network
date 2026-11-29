import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, History, ListChecks } from "lucide-react";
import { EmptyState, PageHeading, StatusBadge } from "@/components/ui";
import { HorizontalBars } from "@/components/charts";
import ActivityFeed from "@/components/activity-feed";
import BlastLedger from "@/components/blast-ledger";
import { roleNames } from "@/components/team-roles";
import { requireRole } from "@/lib/auth";
import { listBlasts } from "@/lib/blasts";
import { listActivity, memberMediaReach, memberStats } from "@/lib/owner-monitor";
import "@/app/css/owner.css";
import "@/app/css/blasts.css";

export const dynamic = "force-dynamic";

const number = new Intl.NumberFormat("id-ID");
const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

/** Everything one account has done: what they blasted, where it went live, and their recent activity. */
export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireRole("OWNER");
  const { id } = await params;
  const [stats] = await memberStats([id]);
  if (!stats) notFound();
  const [reach, berita, activity] = await Promise.all([
    memberMediaReach(id),
    listBlasts(viewer.id, 1, 10, { authorId: id }),
    listActivity({ userId: id, take: 15 }),
  ]);

  return <>
    <Link className="bl-back" href="/users"><ArrowLeft size={16} aria-hidden="true" />Kembali ke Pengguna</Link>
    <PageHeading
      title={stats.name}
      subtitle={`${stats.email} · ${stats.roles.map((r) => roleNames[r] || r).join(", ") || "Belum punya peran"}`}
      action={<StatusBadge status={stats.status} />}
    />

    <section className="ow-kpis" aria-label="Ringkasan pengguna">
      <div className="ow-kpi"><span>Berita 30 hari</span><strong>{number.format(stats.berita30)}</strong><small>{number.format(stats.beritaTotal)} sejak awal</small></div>
      <div className="ow-kpi"><span>Link terbit 30 hari</span><strong>{number.format(stats.links30)}</strong><small>{number.format(stats.linksTotal)} sejak awal</small></div>
      <div className="ow-kpi"><span>Media yang boleh dipakai</span><strong>{number.format(stats.mediaCount)}</strong><small>{reach.length} media sudah menerima beritanya</small></div>
      <div className="ow-kpi"><span>Terakhir aktif</span><strong style={{ fontSize: "1.1rem" }}>{stats.lastActivity ? dateFormat.format(stats.lastActivity) : "Belum ada"}</strong><small>{stats.lastLoginAt ? `Masuk ${dateFormat.format(stats.lastLoginAt)}` : "Belum pernah masuk"}</small></div>
    </section>

    <section className="card stack" aria-labelledby="sebaran">
        <h2 id="sebaran">Sebaran ke media</h2>
        {reach.length
          ? <HorizontalBars rows={reach} unit="link terbit" />
          : <p className="muted">Belum ada berita dari pengguna ini yang terbit.</p>}
    </section>
    <section className="card stack" aria-labelledby="aktivitas-terbaru">
        <div className="row-between">
          <h2 id="aktivitas-terbaru">Aktivitas terbaru</h2>
          <Link className="btn btn-sm" href={`/activity?user=${id}`}><History size={16} aria-hidden="true" />Semua</Link>
        </div>
        {activity.items.length ? <ActivityFeed items={activity.items} showActor={false} /> : <p className="muted">Belum ada aktivitas tercatat.</p>}
    </section>

    <section className="stack" aria-labelledby="berita-pengguna">
      <div className="row-between">
        <h2 id="berita-pengguna">Berita yang diblast</h2>
        {berita.total > berita.items.length && <Link className="btn btn-sm" href={`/blasts?user=${id}&view=lembar`}><ListChecks size={16} aria-hidden="true" />Lihat {number.format(berita.total)} berita</Link>}
      </div>
      {berita.items.length
        ? <BlastLedger items={berita.items} startIndex={1} />
        : <EmptyState title="Belum ada berita" detail="Berita yang dibuat pengguna ini akan muncul di sini, lengkap dengan media tujuan dan status terbitnya." />}
    </section>
  </>;
}
