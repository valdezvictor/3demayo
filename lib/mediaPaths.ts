import path from "path"
// Uploaded brand images live OUTSIDE the app folder so a rebuild never deletes them.
export const UPLOAD_DIR = process.env.UPLOAD_DIR || "/opt/3demayo/uploads/brands"
export const SAFE_FILE = /^[a-z0-9][a-z0-9-]{0,80}\.(webp|jpg|png)$/
export const MIME: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" }
export const filePath = (name: string) => path.join(UPLOAD_DIR, name)

// Detect the real image type from the first bytes (never trust the file name or the browser's claim).
export function sniff(buf: Buffer): "webp" | "jpg" | "png" | null {
  if (buf.length > 12 && buf.slice(0, 4).toString("latin1") === "RIFF" && buf.slice(8, 12).toString("latin1") === "WEBP") return "webp"
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg"
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png"
  return null
}
