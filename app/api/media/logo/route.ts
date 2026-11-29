import { v2 as cloudinary } from "cloudinary";
import { randomUUID } from "node:crypto";
import { requireRole, requireSameOrigin } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

/** Logos are small: 2 MB is plenty for a masthead and keeps abuse cheap. SVG is refused because it can carry script. */
const MAX_BYTES = 2 * 1024 * 1024;

function kind(bytes: Uint8Array) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

/** Uploads a media logo to Cloudinary and returns its address for the media's theme. */
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const user = await requireRole("OWNER", "ADMIN");
    if (!rateLimit(`logo:${user.id}`, 30, 60 * 60 * 1000)) return Response.json({ error: "Terlalu banyak unggahan. Coba lagi nanti." }, { status: 429 });
    const declared = Number(request.headers.get("content-length") ?? 0);
    if (declared > MAX_BYTES + 64 * 1024) return Response.json({ error: "Logo terlalu besar. Maksimal 2 MB." }, { status: 413 });
    const file = (await request.formData()).get("file");
    if (!(file instanceof File)) return Response.json({ error: "Pilih file gambar logo." }, { status: 400 });
    if (file.size > MAX_BYTES) return Response.json({ error: "Logo terlalu besar. Maksimal 2 MB." }, { status: 413 });
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!kind(bytes)) return Response.json({ error: "Logo harus PNG, JPG, atau WEBP." }, { status: 415 });
    const { CLOUDINARY_CLOUD_NAME: cloud_name, CLOUDINARY_API_KEY: api_key, CLOUDINARY_API_SECRET: api_secret } = process.env;
    if (!cloud_name || !api_key || !api_secret) return Response.json({ error: "Penyimpanan gambar belum diatur di server." }, { status: 503 });
    cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
    const result = await new Promise<{ secure_url: string; width: number; height: number }>((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: "nnms/logos", public_id: randomUUID(), resource_type: "image", allowed_formats: ["jpg", "png", "webp"], transformation: [{ height: 240, crop: "limit" }] },
        (error, res) => (error || !res ? reject(error ?? new Error("Upload gagal.")) : resolve(res as never)),
      ).end(bytes);
    });
    return Response.json({ url: result.secure_url, width: result.width, height: result.height }, { status: 201 });
  } catch (e) { return jsonError(e); }
}
