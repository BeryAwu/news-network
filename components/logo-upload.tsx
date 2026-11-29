"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import { ImageUp, X } from "lucide-react";

/**
 * Picks a logo file, uploads it, and keeps the resulting address in a hidden `name` field so the
 * surrounding form submits it like any other value. Shows the logo once it is in place.
 */
export default function LogoUpload({ name = "themeLogoUrl", value, onChange }: { name?: string; value: string; onChange: (url: string) => void }) {
  const uid = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(file: File | undefined) {
    if (!file) return;
    setError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setError("Logo harus PNG, JPG, atau WEBP."); return; }
    if (file.size > 2 * 1024 * 1024) { setError("Logo terlalu besar. Maksimal 2 MB."); return; }
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/media/logo", { method: "POST", body: form });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || typeof result.url !== "string") throw new Error(typeof result.error === "string" ? result.error : "Logo belum terunggah. Coba lagi.");
      onChange(result.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Logo belum terunggah. Coba lagi.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return <div className="field">
    <label htmlFor={`${uid}-file`}>Logo</label>
    <input type="hidden" name={name} value={value} />
    <div className="logo-upload">
      <div className="logo-upload-preview" aria-live="polite">
        {value ? <Image src={value} alt="Logo terpilih" width={180} height={48} unoptimized /> : <span className="muted">Belum ada logo</span>}
      </div>
      <div className="logo-upload-actions">
        <label className="btn" htmlFor={`${uid}-file`} aria-disabled={busy}>
          <ImageUp size={18} aria-hidden="true" />{busy ? "Mengunggah…" : value ? "Ganti logo" : "Unggah logo"}
        </label>
        <input ref={input} id={`${uid}-file`} type="file" accept="image/png,image/jpeg,image/webp" className="visually-hidden" disabled={busy} onChange={(event) => pick(event.target.files?.[0])} aria-describedby={`${uid}-note`} />
        {value && <button type="button" className="btn btn-quiet" onClick={() => onChange("")}><X size={18} aria-hidden="true" />Hapus</button>}
      </div>
    </div>
    <p id={`${uid}-note`} className={error ? "field-error" : "field-help"} role={error ? "alert" : undefined}>
      {error || "PNG, JPG, atau WEBP, maksimal 2 MB. Paling bagus logo mendatar berlatar transparan. Tanpa logo, situs menampilkan nama media."}
    </p>
  </div>;
}
