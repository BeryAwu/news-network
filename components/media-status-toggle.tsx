"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Switch from "@/components/switch";

/** One switch per media: on keeps the site live and in everyone's media list, off takes both away at once. */
export default function MediaStatusToggle({ mediaSiteId, name, active }: { mediaSiteId: string; name: string; active: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(active);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function flip() {
    const next = !on;
    if (!next && !window.confirm(`Nonaktifkan ${name}? Situsnya berhenti tayang dan media ini hilang dari pilihan tim sampai diaktifkan lagi.`)) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/media/status", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mediaSiteId, active: next }) });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || "Status belum berubah. Coba lagi.");
      setOn(next);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Status belum berubah. Coba lagi.");
    } finally { setBusy(false); }
  }

  return <div className="media-toggle">
    <Switch checked={on} onChange={flip} disabled={busy} ariaLabel={`${name}: ${on ? "aktif" : "nonaktif"}`} label={busy ? "Menyimpan…" : on ? "Aktif" : "Nonaktif"}/>
    {error && <span role="alert" className="field-error">{error}</span>}
  </div>;
}
