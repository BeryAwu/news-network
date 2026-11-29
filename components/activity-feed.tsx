import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { ActivityItem } from "@/lib/owner-monitor";
import "@/app/css/owner.css";

const when = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

const KIND_LABEL: Record<string, string> = { berita: "Berita", terbit: "Terbit", media: "Media", tim: "Tim", gambar: "Gambar", sistem: "Sistem" };

/** Audit rows as a readable timeline: who, did what, on which media, with a link to look closer. */
export default function ActivityFeed({ items, showActor = true }: { items: ActivityItem[]; showActor?: boolean }) {
  return (
    <ol className="ow-feed">
      {items.map((item) => (
        <li key={item.id} className="ow-feed-row" data-kind={item.kind ?? "lain"}>
          <time className="ow-feed-when num" dateTime={item.at.toISOString()}>{when.format(item.at)}</time>
          <div className="ow-feed-body">
            <p>
              {showActor && (item.actor ? <Link className="ow-feed-actor" href={`/users/${item.actor.id}`}>{item.actor.name}</Link> : <strong>Sistem</strong>)}
              {showActor && " "}
              <span>{showActor ? item.label.charAt(0).toLowerCase() + item.label.slice(1) : item.label}</span>
              {item.media && <span className="muted"> · {item.media}</span>}
            </p>
            {item.title && (item.href
              ? <Link className="ow-feed-title" href={item.href} {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{item.title}{item.external && <ExternalLink size={14} aria-label="(buka situs)" />}</Link>
              : <span className="ow-feed-title muted">{item.title}</span>)}
            {!item.title && item.href && !item.external && <Link className="ow-feed-title" href={item.href}>Lihat detail</Link>}
          </div>
          <span className="ow-feed-kind">{KIND_LABEL[item.kind ?? ""] ?? "Lain"}</span>
        </li>
      ))}
    </ol>
  );
}
