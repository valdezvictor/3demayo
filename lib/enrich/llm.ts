// Thin REST adapters for the two providers. Keys come from the server environment only.
export type Provider = "anthropic" | "gemini"

export function providerProblem(p: Provider): string | null {
  if (p === "anthropic") return process.env.ANTHROPIC_API_KEY ? null : "ANTHROPIC_API_KEY is not set on the server"
  if (!process.env.GEMINI_API_KEY) return "GEMINI_API_KEY is not set on the server"
  if (!process.env.GEMINI_MODEL) return "GEMINI_MODEL is not set on the server (name the Gemini model to use)"
  return null
}

export function modelName(p: Provider): string {
  return p === "anthropic" ? (process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5") : (process.env.GEMINI_MODEL || "")
}

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<any> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 55000)
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: ctl.signal })
    const txt = await res.text()
    if (!res.ok) throw new Error(`AI provider answered HTTP ${res.status}: ${txt.replace(/\s+/g, " ").slice(0, 200)}`)
    try { return JSON.parse(txt) } catch { throw new Error("AI provider returned something that was not JSON") }
  } catch (e: any) {
    if (e?.name === "AbortError") throw new Error("The AI provider took too long to answer")
    throw e
  } finally { clearTimeout(timer) }
}

export async function runLlm(p: Provider, system: string, user: string): Promise<string> {
  if (p === "anthropic") {
    const d = await post("https://api.anthropic.com/v1/messages",
      { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
      { model: modelName(p), max_tokens: 4000, temperature: 0, system, messages: [{ role: "user", content: user }] })
    return (d?.content || []).map((c: any) => (c?.type === "text" ? c.text : "")).join("")
  }
  const d = await post(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName(p))}:generateContent`,
    { "x-goog-api-key": process.env.GEMINI_API_KEY! },
    { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }],
      tools: [{ google_search: {} }], generationConfig: { temperature: 0 } })
  return (d?.candidates?.[0]?.content?.parts || []).map((x: any) => x?.text || "").join("")
}

export function parseJsonObject(text: string): any {
  const t = text.replace(/```(?:json)?/gi, "")
  const a = t.indexOf("{"), b = t.lastIndexOf("}")
  if (a < 0 || b <= a) throw new Error("The AI answer had no JSON in it")
  try { return JSON.parse(t.slice(a, b + 1)) } catch { throw new Error("The AI answer was not valid JSON") }
}
