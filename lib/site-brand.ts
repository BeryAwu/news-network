/**
 * What makes each media site look like itself: an edition (masthead, type and layout treatment) and a colour.
 * Every media shares one page structure; the edition only restyles it, so SEO markup stays identical.
 * Plain data so the dashboard form, the favicon route and the public site can all import it.
 */
export const DEFAULT_SITE_COLOR = "#0b5394";

export const SITE_EDITIONS = [
  { key: "harian", label: "Harian", hint: "Broadsheet: nama media serif di tengah, judul serif, garis tipis." },
  { key: "metro", label: "Metro", hint: "Portal: kepala halaman penuh warna media, judul tegas, padat." },
  { key: "kabar", label: "Kabar", hint: "Modern: huruf grotesk tebal, garis warna di atas tiap rubrik." },
  { key: "warta", label: "Warta", hint: "Kepala halaman gelap, judul slab yang kuat, kesan majalah." },
  { key: "lini", label: "Lini", hint: "Minimalis: banyak ruang putih, judul ringkas, daftar bernomor." },
  { key: "pos", label: "Pos", hint: "Tabloid: nama media dalam blok warna, judul huruf kapital condensed, label rubrik berlatar." },
  { key: "jurnal", label: "Jurnal", hint: "Koran klasik: kertas krem, nama media serif rata kiri, foto utama di kanan." },
  { key: "pena", label: "Pena", hint: "Majalah editorial: judul serif halus, ruang lega, menu huruf kecil di tengah." },
  { key: "sinar", label: "Sinar", hint: "Cerah: kepala rubrik berlatar warna media, kartu bergaris warna di atas." },
  { key: "tribun", label: "Tribun", hint: "Portal padat: menu berwarna media di bawah kepala putih, label rubrik kotak." },
] as const;
/** Headline typeface a media can pick on top of its edition. "edisi" keeps the edition's own choice. */
export const SITE_FONTS = [
  { key: "edisi", label: "Ikuti gaya edisi", sample: "inherit" },
  { key: "serif", label: "Serif klasik (Libre Baskerville)", sample: "\"Libre Baskerville\", Georgia, serif" },
  { key: "slab", label: "Slab tegas (Zilla Slab)", sample: "\"Zilla Slab\", Rockwell, serif" },
  { key: "padat", label: "Padat kapital (Barlow Condensed)", sample: "\"Barlow Condensed\", \"Arial Narrow\", sans-serif" },
  { key: "modern", label: "Modern (Schibsted Grotesk)", sample: "\"Schibsted Grotesk\", Arial, sans-serif" },
] as const;
export type SiteFont = (typeof SITE_FONTS)[number]["key"];
export const SITE_FONT_KEYS = SITE_FONTS.map((f) => f.key) as [SiteFont, ...SiteFont[]];
/** The look a newly added media starts from: the same as the network's main site, told apart by colour and logo. */
export const NEW_MEDIA_EDITION = "harian";

export type SiteEdition = (typeof SITE_EDITIONS)[number]["key"];
export const SITE_EDITION_KEYS = SITE_EDITIONS.map((e) => e.key) as [SiteEdition, ...SiteEdition[]];

/** Newsroom colours that hold white text (contrast ≥ 4.5:1), used when a media has not picked its own. */
const HOUSE_COLORS = ["#b3141b", "#0b5394", "#0f6b4b", "#8a2b6d", "#b4470f", "#1d4f91", "#6b4e16", "#0e6377", "#a01e45", "#3d4f9c"];

/**
 * `ordinal` is the media's position in creation order (see mediaOrdinal in lib/site.ts). Walking the lists in order
 * means consecutive sister sites never share an edition or a colour unless someone picks one.
 */
export function defaultEditionFor(ordinal: number): SiteEdition {
  return SITE_EDITION_KEYS[Math.abs(ordinal) % SITE_EDITION_KEYS.length]!;
}
/** Colours step by 3 so an edition's second media does not reuse the first one's colour family. */
export function defaultColorFor(ordinal: number) {
  return HOUSE_COLORS[(Math.abs(ordinal) * 3) % HOUSE_COLORS.length]!;
}
