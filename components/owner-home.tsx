import Link from "next/link";
import { CircleAlert, History } from "lucide-react";
import { PageHeading, StatusBadge } from "@/components/ui";
import { DayBars, HorizontalBars } from "@/components/charts";
import ActivityFeed from "@/components/activity-feed";
import { listActivity, memberStats, ownerOverview } from "@/lib/owner-monitor";
import "@/app/css/owner.css";

const number = new Intl.NumberFormat("id-ID");
const shortDate = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

/** The owner's home: how the network is doing, who is producing, and what happened last. No writing tools. */
export default async function OwnerHome({ name }: { name: string }) {
  const [o, members, recent] = await Promise.all([ownerOverview(), memberStats(), listActivity({ take: 12 })]);
  const team = members.filter((m) => !m.roles.includes("OWNER")).sort((a, b) => b.links30 - a.links30 || b.berita30 - a.berita30);
  const published14 = o.publishedPerDay.reduce((sum, d) => sum + d.count, 0);

  return <>
    <PageHeading title={`Halo, ${name.split(" ")[0]}`} subtitle="Pantauan seluruh redaksi: produksi berita, media, dan aktivitas tim." action={<Link className="btn" href="/activity"><History size={18} aria-hidden="true" />Aktivitas pengguna</Link>} />

    {o.failed > 0 && (
      <div className="notice notice-warn" role="status">
        <CircleAlert size={20} aria-hidden="true" />
        <span>{number.format(o.failed)} link gagal terbit. <Link href="/activity?kind=terbit">Lihat aktivitas penerbitan</Link></span>
      </div>
    )}

    <section className="ow-kpis" aria-label="Angka utama 30 hari terakhir">
      <div className="ow-kpi"><span>Berita dibuat</span><strong>{number.format(o.berita30)}</strong><small>30 hari terakhir</small></div>
      <div className="ow-kpi"><span>Link terbit</span><strong>{number.format(o.links30)}</strong><small>30 hari, semua media</small></div>
      <div className="ow-kpi"><span>Media tayang</span><strong>{number.format(o.mediaLive)}<small> / {number.format(o.mediaTotal)}</small></strong><small>punya domain terverifikasi</small></div>
      <div className="ow-kpi"><span>Pengguna aktif</span><strong>{number.format(o.active7)}<small> / {number.format(o.activeMembers)}</small></strong><small>masuk dalam 7 hari</small></div>
    </section>

    <div className="grid-2">
      <section className="card stack" aria-labelledby="terbit-harian">
        <div className="stack-sm">
          <h2 id="terbit-harian">Link terbit, 14 hari</h2>
          <p className="muted">{published14 ? `${number.format(published14)} link terbit dalam dua minggu.` : "Belum ada yang terbit dalam dua minggu terakhir."}</p>
        </div>
        <DayBars data={o.publishedPerDay} label="Jumlah link terbit per hari" />
      </section>
      <section className="card stack" aria-labelledby="per-media">
        <div className="row-between"><h2 id="per-media">Terbit per media, 30 hari</h2><Link href="/media">Kelola media</Link></div>
        {o.perMedia.length ? <HorizontalBars rows={o.perMedia.slice(0, 10)} unit="link terbit" /> : <p className="muted">Belum ada berita yang terbit 30 hari terakhir.</p>}
      </section>
    </div>

    <section className="card stack" aria-labelledby="kinerja-tim">
      <div className="row-between"><h2 id="kinerja-tim">Kinerja pengguna, 30 hari</h2><Link href="/users">Kelola pengguna</Link></div>
      {team.length === 0
        ? <p className="muted">Belum ada anggota tim selain pemilik. Tambahkan di <Link href="/users">Pengguna</Link>.</p>
        : <div className="table-wrap">
          <table className="ow-members">
            <thead><tr><th scope="col">Pengguna</th><th scope="col" className="num">Berita</th><th scope="col" className="num">Link terbit</th><th scope="col" className="num">Media</th><th scope="col">Terakhir aktif</th><th scope="col">Status</th></tr></thead>
            <tbody>
              {team.map((m) => (
                <tr key={m.id}>
                  <td><Link href={`/users/${m.id}`}>{m.name}</Link><div className="muted">{m.email}</div></td>
                  <td className="num">{number.format(m.berita30)}</td>
                  <td className="num">{number.format(m.links30)}</td>
                  <td className="num">{number.format(m.mediaCount)}</td>
                  <td className="num">{m.lastActivity ? shortDate.format(m.lastActivity) : "Belum ada"}</td>
                  <td><StatusBadge status={m.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
    </section>

    <section className="card stack" aria-labelledby="aktivitas">
      <div className="row-between"><h2 id="aktivitas">Aktivitas terbaru</h2><Link href="/activity">Lihat semua</Link></div>
      {recent.items.length ? <ActivityFeed items={recent.items} /> : <p className="muted">Belum ada aktivitas tercatat.</p>}
    </section>
  </>;
}
