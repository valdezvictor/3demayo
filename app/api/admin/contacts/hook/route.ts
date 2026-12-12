import { NextRequest } from "next/server"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { parseJsonObject, providerProblem, runLlm } from "@/lib/enrich/llm"

export const dynamic = "force-dynamic"
export const maxDuration = 60

// Drafts the one-sentence invite hook in Spanish and English from text the admin supplies (a verified story hook).
// Nothing is saved here: the admin reads and edits the draft, then saves it on the contact.
const calls: number[] = []
function overLimit(): boolean {
  const now = Date.now()
  while (calls.length && now - calls[0] > 3600_000) calls.shift()
  if (calls.length >= 60) return true
  calls.push(now)
  return false
}

const SYSTEM = `You write one short, warm sentence that opens a personal first message from a mezcal-registry founder to a producer he just connected with.
Use ONLY facts stated in the text you are given. Never add names, numbers, years, places, awards or claims that are not in it.
Do not flatter beyond what the text says. Write it as an observation about their story ("Me llamó la atención…" / "…stood out to me"), not a sales line.
Return only JSON: {"es": "<one Spanish sentence>", "en": "<one English sentence>"}. Each at most 220 characters.`

function norm(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
}

// Reject drafts that introduce digits or capitalized words (not at a sentence start) absent from the source text.
function addsFacts(out: string, source: string): boolean {
  const src = norm(source)
  for (const d of out.match(/\d[\d.,]*/g) || []) if (!src.includes(norm(d))) return true
  const words = out.split(/\s+/)
  for (let i = 1; i < words.length; i++) {
    const w = words[i].replace(/^[("¿¡“]+|[.,;:!?)"”]+$/g, "")
    if (/^[A-ZÁÉÍÓÚÑÜ][A-Za-zÁÉÍÓÚÑÜáéíóúñü]+$/.test(w) && !/[.!?]$/.test(words[i - 1]) && !src.includes(norm(w))) return true
  }
  return false
}

export async function POST(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  let b: any
  try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const source = typeof b?.text === "string" ? b.text.trim().slice(0, 600) : ""
  if (source.length < 10) return adminJson({ error: "Add the story hook text first" }, { status: 400 })
  const problem = providerProblem("anthropic")
  if (problem) return adminJson({ error: problem }, { status: 503 })
  if (overLimit()) return adminJson({ error: "Hourly draft limit reached. Write it by hand or try later." }, { status: 429 })
  try {
    const d = parseJsonObject(await runLlm("anthropic", SYSTEM, `TEXT:\n${source}`))
    const es = typeof d?.es === "string" ? d.es.trim() : ""
    const en = typeof d?.en === "string" ? d.en.trim() : ""
    if (!es || !en || es.length > 400 || en.length > 400) return adminJson({ error: "The draft came back unusable. Try again or write it by hand." }, { status: 502 })
    if (addsFacts(es, source) || addsFacts(en, source)) return adminJson({ error: "The draft added details that are not in the story hook, so it was discarded. Try again or write it by hand." }, { status: 502 })
    return adminJson({ es, en })
  } catch (e: any) {
    console.error("hook draft failed", e?.message)
    return adminJson({ error: String(e?.message || "Could not draft the sentences").slice(0, 300) }, { status: 502 })
  }
}
