"use client";

import "@/app/css/media.css";
import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { asFailure, failure, readBody } from "@/components/plain-errors";
import LogoUpload from "@/components/logo-upload";
import { SITE_FONTS } from "@/lib/site-brand";

const SWATCHES = ["#b3141b", "#0b5394", "#0f6b4b", "#8a2b6d", "#b4470f", "#1d4f91", "#6b4e16", "#0e6377", "#a01e45", "#111111"];

type Errors = Partial<Record<"name" | "hostname", string>>;

const apiFields = {
  name: "Nama untuk daftar internal terlalu pendek. Tulis minimal 2 huruf.",
  displayName: "Nama merek terlalu pendek. Tulis minimal 2 huruf.",
  newsroomByline: "Nama redaksi terlalu pendek. Tulis minimal 2 huruf.",
  hostname: "Alamat situs belum benar. Tulis alamatnya saja, misalnya berita.example.id.",
  niche: "Fokus liputan maksimal 500 karakter. Persingkat tulisannya.",
  targetAudience: "Pembaca utama maksimal 500 karakter. Persingkat tulisannya.",
  editorialMission: "Misi redaksi maksimal 1.000 karakter. Persingkat tulisannya.",
  toneGuidelines: "Gaya bahasa maksimal 1.000 karakter. Persingkat tulisannya.",
  styleGuidelines: "Panduan penulisan maksimal 1.000 karakter. Persingkat tulisannya.",
  publisherDisclosure: "Keterangan penerbit maksimal 1.500 karakter. Persingkat tulisannya.",
  ownershipDisclosure: "Keterangan kepemilikan maksimal 1.500 karakter. Persingkat tulisannya.",
};

/** Accepts what people paste ("https://Berita.example.id/") and returns the bare host, or null when it cannot be an address. */
function cleanHostname(raw: string) {
  const host = raw.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/\.$/, "");
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/.test(host) && host.length <= 253 ? host : null;
}

export default function MediaForm({ serverIp }: { serverIp?: string }) {
  const router = useRouter();
  const uid = useId();
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ id: string | null; displayName: string; hasAddress: boolean; hostname?: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState(SWATCHES[0]!);
  const [logoUrl, setLogoUrl] = useState("");
  const [font, setFont] = useState("");
  const [tagline, setTagline] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setCreated(null);
    const text = (key: string) => String(data.get(key) || "").trim();
    const hostnameRaw = text("hostname");
    const hostname = hostnameRaw ? cleanHostname(hostnameRaw) : "";
    const errors: Errors = {};
    if (text("name").length < 2) errors.name = apiFields.name;
    if (hostname === null) errors.hostname = "Tulis alamat situsnya saja, tanpa garis miring atau spasi. Contoh: berita.example.id.";
    setFieldErrors(errors);
    const first = (["name", "hostname"] as const).find((key) => errors[key]);
    if (first) {
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    const body: Record<string, string> = {};
    for (const [key, value] of data.entries()) body[key] = String(value).trim();
    body.hostname = hostname ?? "";
    setBusy(true);
    try {
      const response = await fetch("/api/media", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const result = await readBody(response);
      if (!response.ok) throw failure(response.status, result, apiFields, "Media belum tersimpan. Periksa isian di atas, lalu coba lagi.");
      setCreated({ id: typeof result.id === "string" ? result.id : null, displayName: String(result.displayName ?? body.name), hasAddress: Boolean(body.hostname), hostname: body.hostname });
      form.reset(); setName(""); setLogoUrl(""); setTagline(""); setFont("");
      router.refresh();
    } catch (e) {
      const problem = asFailure(e, "Media belum tersimpan. Periksa isian di atas, lalu coba lagi.");
      if (problem.field && problem.field in apiFields && ["name", "hostname"].includes(problem.field)) {
        setFieldErrors({ [problem.field]: problem.message });
        document.getElementById(`${uid}-${problem.field}`)?.focus();
      } else {
        setError(problem.message);
      }
    } finally {
      setBusy(false);
    }
  }

  const advanced = (key: string, label: string, help: string, multiline: boolean, maxLength: number, placeholder: string) => <div className="field">
    <label htmlFor={`${uid}-${key}`}>{label}</label>
    {multiline
      ? <textarea id={`${uid}-${key}`} name={key} maxLength={maxLength} placeholder={placeholder} aria-describedby={`${uid}-${key}-note`}/>
      : <input id={`${uid}-${key}`} name={key} maxLength={maxLength} placeholder={placeholder} autoComplete="off" aria-describedby={`${uid}-${key}-note`}/>}
    <p id={`${uid}-${key}-note`} className="field-help">{help}</p>
  </div>;

  return <form onSubmit={submit} noValidate className="card stack" aria-labelledby={`${uid}-title`}>
    <div className="form-intro">
      <h2 id={`${uid}-title`}>Tambah media baru</h2>
      <p>Cukup nama dan domain. Situsnya langsung jadi dengan tampilan yang sama seperti situs utama; warna, logo, dan huruf membedakannya.</p>
    </div>
    <div className="quick-media">
      <div className="stack">
        <div className="field">
          <label htmlFor={`${uid}-name`}>Nama media <span className="muted">(wajib)</span></label>
          <input id={`${uid}-name`} name="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} placeholder="Kabar Kota" autoComplete="off" aria-required aria-invalid={Boolean(fieldErrors.name)} aria-describedby={`${uid}-name-note`}/>
          <p id={`${uid}-name-note`} className={fieldErrors.name ? "field-error" : "field-help"}>{fieldErrors.name || "Nama yang dilihat pembaca. Penulis artikel otomatis menjadi Redaksi + nama ini."}</p>
        </div>
        <div className="field">
          <label htmlFor={`${uid}-hostname`}>Domain</label>
          <input id={`${uid}-hostname`} name="hostname" maxLength={253} placeholder="kabarkota.id" inputMode="url" autoComplete="off" autoCapitalize="off" aria-invalid={Boolean(fieldErrors.hostname)} aria-describedby={`${uid}-hostname-note`}/>
          <p id={`${uid}-hostname-note`} className={fieldErrors.hostname ? "field-error" : "field-help"}>{fieldErrors.hostname || `Tanpa https://. Arahkan DNS (A record) domain ini ke ${serverIp || "IP server"}; HTTPS dipasang otomatis dalam beberapa menit.`}</p>
        </div>
        <fieldset className="field swatch-field">
          <legend>Warna utama</legend>
          <div className="swatches">
            {SWATCHES.map((swatch) => <label key={swatch} className="swatch" style={{ background: swatch }}>
              <input type="radio" name="swatch" value={swatch} checked={color === swatch} onChange={() => setColor(swatch)} className="visually-hidden"/>
              <span className="visually-hidden">{swatch}</span>
            </label>)}
            <label className="swatch swatch-custom" title="Warna lain">
              <input type="color" value={color} onChange={(event) => setColor(event.target.value)} aria-label="Pilih warna lain"/>
            </label>
          </div>
          <input type="hidden" name="themePrimary" value={color}/>
          <p className="field-help">Untuk kepala halaman, menu, dan tautan. Pilih yang cukup gelap agar tulisan putih terbaca.</p>
        </fieldset>
        <LogoUpload value={logoUrl} onChange={setLogoUrl}/>
        <div className="grid grid-2">
          <div className="field">
            <label htmlFor={`${uid}-font`}>Huruf judul</label>
            <select id={`${uid}-font`} name="themeFont" value={font} onChange={(event) => setFont(event.target.value)}>
              {SITE_FONTS.map((f) => <option key={f.key} value={f.key === "edisi" ? "" : f.key}>{f.key === "edisi" ? "Sama seperti situs utama" : f.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${uid}-tagline`}>Tagline <span className="muted">(opsional)</span></label>
            <input id={`${uid}-tagline`} name="themeTagline" value={tagline} onChange={(event) => setTagline(event.target.value)} maxLength={160} placeholder="Berita terpercaya dari kota Anda" autoComplete="off"/>
          </div>
        </div>
      </div>
      <div className="quick-preview" style={{ "--qp": color } as React.CSSProperties} aria-hidden="true">
        <div className="quick-preview-top"><span>Rabu, 29 November</span><span>Cari</span></div>
        <div className="quick-preview-head">
          {logoUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={logoUrl} alt="" className="quick-preview-logo"/>
            : <strong style={{ fontFamily: SITE_FONTS.find((f) => f.key === font)?.sample ?? "\"Libre Baskerville\", Georgia, serif" }}>{name || "Nama media"}</strong>}
          {tagline && <small>{tagline}</small>}
        </div>
        <div className="quick-preview-nav"><span>Terkini</span><span>Daerah</span><span>Ekonomi</span><span>Olahraga</span></div>
        <div className="quick-preview-body">
          <div className="quick-preview-photo"/>
          <div className="stack-sm">
            <span className="quick-preview-kicker">Daerah</span>
            <strong style={{ fontFamily: SITE_FONTS.find((f) => f.key === font)?.sample ?? "\"Libre Baskerville\", Georgia, serif" }}>Judul berita utama tampil seperti ini</strong>
            <span className="quick-preview-line"/><span className="quick-preview-line short"/>
          </div>
        </div>
      </div>
    </div>

    <details className="advanced">
      <summary>Pengaturan lanjutan <span className="muted">(boleh dilewati)</span></summary>
      <div className="stack advanced-body">
        <p className="muted">Pengaturan ini membantu AI menulis sesuai gaya media Anda dan mengisi bagian bawah situs.</p>
        <div className="grid grid-2">
          {advanced("niche", "Fokus liputan", "Topik utama media, misalnya ekonomi daerah. AI memakainya agar draf tidak melenceng.", false, 500, "Ekonomi daerah")}
          {advanced("targetAudience", "Pembaca utama", "Siapa yang membaca, misalnya pelaku UMKM di Jawa Timur.", false, 500, "Pelaku UMKM")}
          {advanced("editorialMission", "Misi redaksi", "Satu atau dua kalimat tentang tujuan media. Jadi pegangan AI saat menulis.", true, 1000, "")}
          {advanced("toneGuidelines", "Gaya bahasa", "Nada tulisan, misalnya lugas dan tanpa istilah teknis.", true, 1000, "")}
          {advanced("styleGuidelines", "Panduan penulisan", "Aturan khusus, misalnya judul maksimal 12 kata.", true, 1000, "")}
          <div className="field">
            <label htmlFor={`${uid}-language`}>Bahasa artikel</label>
            <select id={`${uid}-language`} name="language" defaultValue="Indonesian" aria-describedby={`${uid}-language-note`}><option value="Indonesian">Bahasa Indonesia</option><option value="English">Bahasa Inggris</option></select>
            <p id={`${uid}-language-note`} className="field-help">Bahasa yang dipakai AI untuk draf artikel.</p>
          </div>
          {advanced("publisherDisclosure", "Keterangan penerbit", "Tampil di bagian bawah situs publik. Tulis nama badan penerbit.", true, 1500, "")}
          {advanced("ownershipDisclosure", "Keterangan kepemilikan", "Tampil di bagian bawah situs publik. Tulis siapa pemilik media.", true, 1500, "")}
        </div>
      </div>
    </details>

    {error && <div role="alert" className="notice notice-error">{error}</div>}
    {created && <div role="status" className="notice notice-success">
      <div className="stack-sm">
        <strong>Media {created.displayName} sudah dibuat.</strong>
        <span>{created.hasAddress
          ? `Situs ${created.hostname} sudah aktif dan langsung muncul di pilihan media tim. Pastikan DNS domain mengarah ke ${serverIp || "server"}; HTTPS terpasang otomatis dalam beberapa menit.`
          : "Tambahkan domainnya supaya situs bisa dibuka pembaca."}</span>
        {created.id && <Link className="btn" href={`/media?site=${created.id}`}>Kelola media ini</Link>}
      </div>
    </div>}
    <div className="actions"><button type="submit" disabled={busy} className="btn btn-primary">{busy ? "Membuat media…" : "Buat media"}</button></div>
  </form>;
}
