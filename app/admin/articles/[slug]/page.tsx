"use client"
import { useState, useEffect, useCallback, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"

const CDM_API = "https://api.techcial.com/api"
const CDM_PUBLISH_API = "https://api.techcial.com/v1/content/publish"
const BRAND_ID = 3
const BRAND = "3demayo"
const CATEGORIES = ["editorial", "producer", "region", "agave_variety", "palenque"]

type ReviewResult = {
  score: number
  status: string
  notes: string[]
  word_count: number
}

function ArticleEditor({ slug }: { slug: string }) {
  const searchParams = useSearchParams()
  const articleId = searchParams.get("id")

  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [metaTitle, setMetaTitle] = useState("")
  const [metaDesc, setMetaDesc] = useState("")
  const [category, setCategory] = useState("editorial")
  const [status, setStatus] = useState("draft")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [review, setReview] = useState<ReviewResult | null>(null)
  const [saved, setSaved] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [publishedOk, setPublishedOk] = useState(false)
  const [activeTab, setActiveTab] = useState<"body" | "meta">("body")

  const load = useCallback(async () => {
    if (!articleId) { setLoading(false); return }
    const r = await fetch(`${CDM_API}/cdm/articles/${articleId}?brand_id=${BRAND}`)
    if (r.ok) {
      const d = await r.json()
      setTitle(d.title || ""); setBody(d.body || "")
      setMetaTitle(d.meta_title || ""); setMetaDesc(d.meta_description || "")
      setCategory(d.category || "editorial"); setStatus(d.status || "draft")
      if (d.seo_score) {
        let notes: string[] = []
        try { notes = JSON.parse(d.seo_notes || "[]") } catch { notes = [] }
        setReview({ score: d.seo_score, status: d.seo_status, notes, word_count: 0 })
      }
    }
    setLoading(false)
  }, [articleId])

  useEffect(() => { load() }, [load])

  const save = async (newStatus?: string) => {
    setSaving(true)
    const payload: Record<string, string> = {
      title, body, meta_title: metaTitle, meta_description: metaDesc,
      category, status: newStatus || status
    }
    await fetch(`${CDM_API}/cdm/articles/${articleId}?brand_id=${BRAND}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    if (newStatus) setStatus(newStatus)
    setSaving(false); setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const runReview = async () => {
    setReviewing(true)
    const r = await fetch(`${CDM_API}/cdm/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brand_id: BRAND, article_id: Number(articleId), title, body, meta_description: metaDesc, slug }),
    })
    const d = await r.json()
    setReview({ score: d.score, status: d.status, notes: d.notes, word_count: d.word_count })
    setReviewing(false)
  }

  const publishArticle = async () => {
    if (!articleId) return
    setPublishing(true)
    try {
      const r = await fetch(CDM_PUBLISH_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          article_id: Number(articleId),
          brand_id: BRAND_ID,
          content_type: "article",
        }),
      })
      const d = await r.json()
      if (r.ok && d.published) {
        setStatus("published")
        setPublishedOk(true)
        setTimeout(() => setPublishedOk(false), 4000)
      } else {
        alert(`Publish failed: ${JSON.stringify(d)}`)
      }
    } catch (err) {
      alert(`Publish error: ${err}`)
    }
    setPublishing(false)
  }

  const scoreColor = review
    ? (review.score >= 85 ? "#22c55e" : review.score >= 60 ? "#f59e0b" : "#ef4444")
    : "#6b6358"
  const wordCount = body.trim().split(/\s+/).filter(Boolean).length

  if (loading) return <p style={{ color: "#6b6358" }}>Loading...</p>

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem" }}>
        <div>
          <Link href="/admin/articles" style={{ color: "#6b6358", fontSize: "0.82rem", textDecoration: "none" }}>← Articles</Link>
          <h1 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#e8e2d6", marginTop: "0.3rem" }}>{title || "(untitled)"}</h1>
          <p style={{ color: "#4a4440", fontSize: "0.78rem", fontFamily: "monospace", marginTop: "0.1rem" }}>{slug} · id:{articleId}</p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          {saved && <span style={{ color: "#22c55e", fontSize: "0.82rem" }}>✓ Saved</span>}
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            style={{ background: "#1a1916", color: "#9a9080", border: "1px solid #2a2720", borderRadius: 6, padding: "0.5rem 0.75rem", fontSize: "0.85rem" }}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
          <button onClick={() => save()} disabled={saving}
            style={{ background: "#2a2720", color: "#e8e2d6", border: "none", borderRadius: 8, padding: "0.6rem 1rem", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>
            {saving ? "Saving..." : "Save"}
          </button>
          {publishedOk && <span style={{ color: "#22c55e", fontSize: "0.82rem" }}>✓ Published + IndexNow</span>}
          {status !== "published" && review && review.score >= 60 && (
            <button onClick={publishArticle} disabled={publishing}
              style={{ background: publishing ? "#166534" : "#22c55e", color: "white", border: "none", borderRadius: 8, padding: "0.6rem 1rem", fontWeight: 700, fontSize: "0.85rem", cursor: publishing ? "not-allowed" : "pointer", opacity: publishing ? 0.7 : 1 }}>
              {publishing ? "Publishing..." : "Publish + IndexNow"}
            </button>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: "1.5rem" }}>
        <div>
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ color: "#6b6358", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "0.3rem" }}>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)}
              style={{ width: "100%", padding: "0.75rem", background: "#111", border: "1px solid #2a2720", borderRadius: 8, color: "#e8e2d6", fontSize: "1rem", fontWeight: 600, boxSizing: "border-box" }}
              placeholder="Título del artículo" />
            <p style={{ color: title.length > 65 ? "#ef4444" : "#4a4440", fontSize: "0.72rem", marginTop: "0.2rem" }}>{title.length} / 65 chars</p>
          </div>

          <div style={{ marginBottom: "1rem" }}>
            <label style={{ color: "#6b6358", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "0.3rem" }}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              style={{ background: "#111", color: "#e8e2d6", border: "1px solid #2a2720", borderRadius: 6, padding: "0.5rem 0.75rem", fontSize: "0.88rem" }}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div style={{ display: "flex", gap: "0.25rem", marginBottom: "0.75rem" }}>
            {(["body", "meta"] as const).map((t) => (
              <button key={t} onClick={() => setActiveTab(t)} style={{
                padding: "0.4rem 0.9rem", borderRadius: 6, border: "none", cursor: "pointer", fontSize: "0.82rem",
                fontWeight: activeTab === t ? 700 : 400,
                background: activeTab === t ? "#c8832a" : "#1a1916",
                color: activeTab === t ? "white" : "#6b6358",
              }}>{t === "body" ? "Body" : "Meta Tags"}</button>
            ))}
          </div>

          {activeTab === "body" ? (
            <div>
              <textarea value={body} onChange={(e) => setBody(e.target.value)}
                style={{ width: "100%", height: 480, padding: "1rem", background: "#111", border: "1px solid #2a2720", borderRadius: 8, color: "#e8e2d6", fontSize: "0.9rem", lineHeight: 1.7, fontFamily: "monospace", boxSizing: "border-box", resize: "vertical" }}
                placeholder="Cuerpo del artículo. Usa ## para H2, ### para H3..." />
              <p style={{ color: wordCount >= 800 ? "#22c55e" : wordCount >= 500 ? "#f59e0b" : "#6b6358", fontSize: "0.75rem", marginTop: "0.3rem" }}>
                {wordCount} words {wordCount >= 800 ? "✓" : wordCount >= 500 ? "(aim for 800+)" : "(minimum 300)"}
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ color: "#6b6358", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "0.3rem" }}>Meta Title</label>
                <input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)}
                  style={{ width: "100%", padding: "0.75rem", background: "#111", border: "1px solid #2a2720", borderRadius: 8, color: "#e8e2d6", fontSize: "0.9rem", boxSizing: "border-box" }}
                  placeholder="Meta title (40-65 chars)" />
                <p style={{ color: metaTitle.length > 65 ? "#ef4444" : "#4a4440", fontSize: "0.72rem", marginTop: "0.2rem" }}>{metaTitle.length} / 65</p>
              </div>
              <div>
                <label style={{ color: "#6b6358", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: "0.3rem" }}>Meta Description</label>
                <textarea value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} rows={3}
                  style={{ width: "100%", padding: "0.75rem", background: "#111", border: "1px solid #2a2720", borderRadius: 8, color: "#e8e2d6", fontSize: "0.9rem", lineHeight: 1.6, boxSizing: "border-box", resize: "none" }}
                  placeholder="Meta description (120-160 chars)" />
                <p style={{ color: metaDesc.length > 160 ? "#ef4444" : metaDesc.length >= 120 ? "#22c55e" : "#6b6358", fontSize: "0.72rem", marginTop: "0.2rem" }}>{metaDesc.length} / 160</p>
              </div>
            </div>
          )}
        </div>

        <div>
          <div style={{ background: "#111", border: "1px solid #1a1a1a", borderRadius: 12, padding: "1.25rem", position: "sticky", top: "1rem" }}>
            <h3 style={{ color: "#e8e2d6", fontWeight: 700, fontSize: "0.9rem", marginBottom: "1rem" }}>SEO Review</h3>
            {review && (
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: "0.4rem", marginBottom: "0.5rem" }}>
                  <span style={{ fontSize: "2.5rem", fontWeight: 900, color: scoreColor, lineHeight: 1 }}>{review.score}</span>
                  <span style={{ color: "#6b6358", fontSize: "0.85rem" }}>/100</span>
                </div>
                <span style={{ background: "#1a1916", color: scoreColor, fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.5rem", borderRadius: 4, textTransform: "uppercase" }}>
                  {review.status}
                </span>
                <div style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {review.notes.map((note, i) => (
                    <p key={i} style={{ color: "#9a9080", fontSize: "0.78rem", lineHeight: 1.5, paddingLeft: "0.75rem", borderLeft: "2px solid #2a2720" }}>{note}</p>
                  ))}
                </div>
              </div>
            )}
            <button onClick={runReview} disabled={reviewing}
              style={{ width: "100%", background: "#1f1208", border: "1px solid #c8832a", color: "#c8832a", borderRadius: 8, padding: "0.7rem", fontWeight: 700, fontSize: "0.85rem", cursor: "pointer" }}>
              {reviewing ? "Analyzing..." : review ? "Re-run AI Review" : "Run AI Review"}
            </button>
            <div style={{ marginTop: "1.25rem", paddingTop: "1.25rem", borderTop: "1px solid #1a1a1a" }}>
              <p style={{ color: "#6b6358", fontSize: "0.72rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.5rem" }}>Quick Stats</p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                {[
                  { label: "Words", value: wordCount, ok: wordCount >= 800 },
                  { label: "Title", value: `${title.length} ch`, ok: title.length >= 40 && title.length <= 65 },
                  { label: "Meta desc", value: `${metaDesc.length} ch`, ok: metaDesc.length >= 120 && metaDesc.length <= 160 },
                  { label: "Status", value: status, ok: status === "published" },
                ].map(({ label, value, ok }) => (
                  <div key={label} style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#6b6358", fontSize: "0.78rem" }}>{label}</span>
                    <span style={{ color: ok ? "#22c55e" : "#9a9080", fontSize: "0.78rem", fontWeight: 600 }}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default async function ArticleEditorPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<p style={{ color: "#6b6358" }}>Loading editor...</p>}>
      <ArticleEditor slug={(await params).slug} />
    </Suspense>
  )
}
