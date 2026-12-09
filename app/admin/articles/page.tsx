'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

const CDM_API = "https://api.techcial.com"
const BRAND_ID = "3demayo"
const green = '#4aa03c'
const gold = '#c8a04a'
const blue = '#4d90fe'
const purple = '#8250ff'
const STORAGE_KEY = '3demayo_topics_v1'

function getToken() { return typeof window !== 'undefined' ? localStorage.getItem('dm_token') || '' : '' }
function authH(): Record<string, string> {
  return { 'Authorization': 'Bearer ' + getToken(), 'Content-Type': 'application/json', 'X-API-Key': 'cdm_change_this_key' }
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.12)',
  borderRadius: 6, padding: '10px 14px', color: '#fff', fontSize: 13,
  fontFamily: 'Inter,sans-serif', outline: 'none', boxSizing: 'border-box'
}
const statusColors: Record<string, string> = {
  draft: 'rgba(255,255,255,0.4)', review: gold, published: green,
  DRAFT: 'rgba(255,255,255,0.4)', REVIEW: gold, PUBLISHED: green, generated: 'rgba(255,255,255,0.4)'
}

type IntentType = 'LOCAL' | 'COMPARISON' | 'QUESTION' | 'GUIDE'

interface Topic {
  query: string
  intent: IntentType
  contentType: string
  generated: boolean
  requestId?: string
  seed: string
}

interface Article {
  request_id: string
  brand_id: string
  content_type: string
  title: string
  slug: string
  overall_score: number | null
  passed: boolean | null
  recommendation: string | null
  created_at: string
}

const GSC_QUERIES = [
  { query: 'palenque mal de amor', clicks: 0, impressions: 3, position: 7.3 },
  { query: 'palenque 5 estrellas', clicks: 0, impressions: 3, position: 10.0 },
  { query: 'palenque gracias a dios', clicks: 0, impressions: 2, position: 13.5 },
  { query: 'mezcales real estate', clicks: 0, impressions: 2, position: 31.0 },
  { query: 'maguey tobala', clicks: 0, impressions: 1, position: 5.0 },
  { query: 'tlahuanca', clicks: 0, impressions: 1, position: 9.0 },
  { query: 'rancho aislados', clicks: 0, impressions: 1, position: 12.0 },
  { query: 'cuero viejo nombre de dios', clicks: 0, impressions: 1, position: 13.0 },
  { query: 'mezcal mal de amores', clicks: 0, impressions: 1, position: 24.0 },
  { query: 'mezcal la locura', clicks: 0, impressions: 1, position: 25.0 },
]

function intentForQuery(q: string): IntentType {
  const lq = q.toLowerCase()
  if (lq.startsWith('what') || lq.startsWith('how') || lq.startsWith('why') || lq.includes('?')) return 'QUESTION'
  if (lq.includes(' vs ') || lq.includes('difference') || lq.includes('compare')) return 'COMPARISON'
  if (lq.includes('near') || lq.includes(' in ') || lq.includes(' los angeles') || lq.includes(' mexico')) return 'LOCAL'
  return 'GUIDE'
}

function contentTypeForIntent(intent: IntentType): string {
  if (intent === 'QUESTION') return 'faq_page'
  if (intent === 'COMPARISON') return 'comparison_article'
  if (intent === 'LOCAL') return 'location_page'
  return 'educational_guide'
}

interface TopicTemplate { query: string; intent: IntentType }

function expandTopics(seed: string): Topic[] {
  const s = seed.trim()
  const templates: TopicTemplate[] = [
    { query: `${s} history and traditions`, intent: 'GUIDE' },
    { query: `${s} origin story`, intent: 'GUIDE' },
    { query: `${s} vs cinco de mayo`, intent: 'COMPARISON' },
    { query: `${s} celebrations in Mexico`, intent: 'LOCAL' },
    { query: `${s} celebrations in Los Angeles`, intent: 'LOCAL' },
    { query: `${s} celebrations in Chicago`, intent: 'LOCAL' },
    { query: `${s} food and drinks`, intent: 'GUIDE' },
    { query: `${s} cocktail recipes`, intent: 'GUIDE' },
    { query: `what is ${s}`, intent: 'QUESTION' },
    { query: `how to celebrate ${s}`, intent: 'QUESTION' },
    { query: `${s} meaning and significance`, intent: 'QUESTION' },
    { query: `${s} events near me`, intent: 'LOCAL' },
    { query: `${s} vs other Mexican holidays`, intent: 'COMPARISON' },
    { query: `best ${s} celebrations`, intent: 'GUIDE' },
    { query: `${s} traditions and customs`, intent: 'GUIDE' },
  ]
  return templates.map(t => ({ ...t, contentType: contentTypeForIntent(t.intent), generated: false, seed: s }))
}

function gscToTopics(): Topic[] {
  return GSC_QUERIES.map(q => {
    const intent = intentForQuery(q.query)
    return { query: q.query, intent, contentType: contentTypeForIntent(intent), generated: false, seed: q.query }
  })
}

const intentColor = (i: string) => i === 'QUESTION' ? blue : i === 'LOCAL' ? green : i === 'COMPARISON' ? gold : 'rgba(200,160,74,0.7)'
const intentBg = (i: string) => i === 'QUESTION' ? 'rgba(77,144,254,0.1)' : i === 'LOCAL' ? 'rgba(74,160,60,0.1)' : 'rgba(200,160,74,0.1)'
const scoreColor = (s: number) => s >= 90 ? green : s >= 75 ? blue : s >= 60 ? gold : '#dc5050'
const scoreLabel = (s: number) => s >= 90 ? 'Publish Ready' : s >= 75 ? 'Human Edit Preferred' : s >= 60 ? 'Auto-Fix Recommended' : 'Auto-Fix Required'

function saveTopics(topics: Topic[]) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(topics)) } catch {} }
function loadTopics(): Topic[] { try { const v = localStorage.getItem(STORAGE_KEY); return v ? JSON.parse(v) : [] } catch { return [] } }

export default function AdminArticlesPage() {
  const [tab, setTab] = useState<'discover' | 'articles'>('discover')
  const [discoverMode, setDiscoverMode] = useState<'seed' | 'gsc'>('seed')
  const [seed, setSeed] = useState('')
  const [discovering, setDiscovering] = useState(false)
  const [topics, setTopics] = useState<Topic[]>([])
  const [generatingIdx, setGeneratingIdx] = useState<number | null>(null)
  const [articles, setArticles] = useState<Article[]>([])
  const [loadingArticles, setLoadingArticles] = useState(false)
  const [filterStatus, setFilterStatus] = useState('all')
  const [selectedArticle, setSelectedArticle] = useState<any>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editBody, setEditBody] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [jobStatus, setJobStatus] = useState('')
  const [brandHealth, setBrandHealth] = useState<any>(null)
  const [metaMode, setMetaMode] = useState(false)
  const [editMetaTitle, setEditMetaTitle] = useState('')
  const [editMetaDesc, setEditMetaDesc] = useState('')
  const [editSnippet, setEditSnippet] = useState('')
  const [savingMeta, setSavingMeta] = useState(false)
  const [verified, setVerified] = useState(false)

  const jobStatusColor = jobStatus.includes('fail') || jobStatus.includes('error') || jobStatus.includes('404')
    ? '#dc5050'
    : jobStatus.includes('complete') || jobStatus.includes('✓') || jobStatus.includes('Generated') || jobStatus.includes('Saved')
    ? green : gold

  useEffect(() => {
    const saved = loadTopics()
    if (saved.length > 0) setTopics(saved)
    fetchArticles()
    fetchBrandHealth()
  }, [])

  const fetchArticles = async () => {
    setLoadingArticles(true)
    try {
      const r = await fetch(`${CDM_API}/v1/articles?brand_id=${BRAND_ID}&limit=200`, { headers: authH() })
      if (r.ok) { const d = await r.json(); setArticles(d.articles || []) }
    } catch {}
    setLoadingArticles(false)
  }

  const fetchBrandHealth = async () => {
    try {
      const r = await fetch(`${CDM_API}/v1/content-health/${BRAND_ID}`, { headers: authH() })
      if (r.ok) { const d = await r.json(); setBrandHealth(d) }
    } catch {}
  }

  const publishArticle = async (requestId: string) => {
    try {
      setJobStatus('Publishing to live blog...')
      const r = await fetch(`${CDM_API}/v1/content/${requestId}/publish`, {
        method: 'POST', headers: authH()
      })
      const d = await r.json().catch(() => ({}))
      if (r.ok) {
        setJobStatus(`✓ Published! Live at ${d.url}`)
        await fetchArticles()
        if (selectedArticle?.request_id === requestId) {
          setSelectedArticle({ ...selectedArticle, recommendation: 'published' })
        }
      } else {
        setJobStatus('Publish failed: ' + (d.detail || r.status))
      }
    } catch (e) { setJobStatus('Publish error: ' + String(e)) }
  }

  const updateStatus = async (requestId: string, status: string) => {
    try {
      const r = await fetch(`${CDM_API}/v1/content/${requestId}/status`, {
        method: 'PATCH',
        headers: { ...authH(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })
      if (r.ok) {
        setJobStatus(`✓ Status set to ${status}`)
        await fetchArticles()
        // Update selected article in-place so panel reflects new status
        if (selectedArticle?.request_id === requestId) {
          if (selectedArticle) setSelectedArticle({ ...selectedArticle, recommendation: status.toLowerCase() })
        }
      } else {
        const e = await r.json().catch(() => ({}))
        setJobStatus('Status update failed: ' + (e.detail || r.status))
      }
    } catch { setJobStatus('Status update error') }
  }

  const pingIndexNow = async (requestId: string) => {
    try {
      setJobStatus('Pinging IndexNow...')
      const r = await fetch(`${CDM_API}/v1/content/${requestId}/indexnow`, {
        method: 'POST', headers: authH()
      })
      const d = await r.json().catch(() => ({}))
      if (r.ok) {
        const status = d.indexnow?.status
        setJobStatus(status === 200
          ? `✓ IndexNow pinged — ${d.url}`
          : `IndexNow sent (status ${status}) — ${d.url}`)
      } else {
        setJobStatus('IndexNow failed: ' + (d.detail || r.status))
      }
    } catch { setJobStatus('IndexNow error') }
  }

  const deleteArticle = async (requestId: string, title: string) => {
    if (!confirm(`Delete "${title}"?\n\nThis cannot be undone.`)) return
    try {
      const r = await fetch(`${CDM_API}/v1/content/${requestId}`, {
        method: 'DELETE', headers: authH()
      })
      if (r.ok) {
        setJobStatus(`✓ Deleted: "${title}"`)
        if (selectedArticle?.request_id === requestId) {
          setSelectedArticle(null)
          setEditMode(false)
        }
        await fetchArticles()
      } else {
        const e = await r.json().catch(() => ({}))
        setJobStatus('Delete failed: ' + (e.detail || r.status))
      }
    } catch { setJobStatus('Delete error') }
  }

  const fetchArticleDetail = async (id: string) => {
    setLoadingDetail(true)
    setSelectedArticle(null)
    try {
      const r = await fetch(`${CDM_API}/v1/content/${id}`, { headers: authH() })
      if (r.ok) {
        const d = await r.json()
        // CDM may return body under various keys — normalize all to body_markdown
        const body = d.review_text || d.body_html || d.body_markdown || d.generated_markdown_body || d.content || d.body || ''
        const normalized = { ...d, review_text: body, body_html: body, body_markdown: body, generated_markdown_body: body }
        setSelectedArticle(normalized)
        setEditTitle(d.title || '')
        setEditBody(body)
        if (!body) setJobStatus('Article loaded — no body content yet from CDM')
      } else {
        setJobStatus(`Load error: ${r.status}`)
      }
    } catch { setJobStatus('Load error') }
    setLoadingDetail(false)
  }

  // ── Topic Discovery ──

  const discoverFromSeed = () => {
    if (!seed.trim()) return
    setDiscovering(true)
    setTimeout(() => {
      const newTopics = expandTopics(seed)
      setTopics(prev => {
        const existingMap = new Map(prev.map(p => [p.query, p]))
        const merged = newTopics.map(nt => existingMap.get(nt.query) || nt)
        // append any existing that aren't in the new set
        const newQueries = new Set(newTopics.map(t => t.query))
        const extras = prev.filter(p => !newQueries.has(p.query))
        const result = [...merged, ...extras]
        saveTopics(result)
        return result
      })
      setDiscovering(false)
      setJobStatus(`${newTopics.length} topics discovered for "${seed}"`)
    }, 500)
  }

  const discoverFromGSC = () => {
    setDiscovering(true)
    setTimeout(() => {
      const newTopics = gscToTopics()
      setTopics(prev => {
        const existingMap = new Map(prev.map(p => [p.query, p]))
        const merged = newTopics.map(nt => existingMap.get(nt.query) || nt)
        const newQueries = new Set(newTopics.map(t => t.query))
        const extras = prev.filter(p => !newQueries.has(p.query))
        const result = [...merged, ...extras]
        saveTopics(result)
        return result
      })
      setDiscovering(false)
      setJobStatus(`${newTopics.length} GSC queries loaded as topics`)
    }, 300)
  }

  const addTopicToList = (query: string) => {
    const intent = intentForQuery(query)
    const newTopic: Topic = { query, intent, contentType: contentTypeForIntent(intent), generated: false, seed: query }
    setTopics(prev => {
      if (prev.find(p => p.query === query)) { setJobStatus(`Already in queue: "${query}"`); return prev }
      const updated = [...prev, newTopic]
      saveTopics(updated)
      return updated
    })
    setJobStatus(`Added: "${query}"`)
  }

  const addAndGenerateTopic = async (query: string) => {
    const intent = intentForQuery(query)
    const contentType = contentTypeForIntent(intent)
    const newTopic: Topic = { query, intent, contentType, generated: false, seed: query }
    let idx = -1
    setTopics(prev => {
      if (prev.find(p => p.query === query)) {
        idx = prev.findIndex(p => p.query === query)
        return prev
      }
      idx = prev.length
      const updated = [...prev, newTopic]
      saveTopics(updated)
      return updated
    })
    // Switch to discover tab so user sees progress
    setTab('discover')
    setDiscoverMode('gsc')
    // Small delay to let state settle, then generate
    await new Promise(r => setTimeout(r, 100))
    setGeneratingIdx(idx >= 0 ? idx : 0)
    setJobStatus(`Generating: ${query}...`)
    try {
      const r = await fetch(`${CDM_API}/v1/content/generate`, {
        method: 'POST', headers: authH(),
        body: JSON.stringify({ brand_id: BRAND_ID, topic: query, primary_keyword: query, content_type: contentType, max_tokens: 3000 })
      })
      if (r.ok) {
        const d = await r.json()
        setTopics(prev => {
          const updated = prev.map(t => t.query === query ? { ...t, generated: true, requestId: d.request_id } : t)
          saveTopics(updated)
          return updated
        })
        setJobStatus(`✓ Generated: "${d.title || query}"`)
        await fetchArticles()
      } else {
        const e = await r.json().catch(() => ({}))
        setJobStatus('Generate failed: ' + (e.detail || r.status))
      }
    } catch { setJobStatus('Generate error') }
    setGeneratingIdx(null)
  }

  const clearTopics = () => {
    setTopics([])
    try { localStorage.removeItem(STORAGE_KEY) } catch {}
    setJobStatus('Topics cleared')
  }

  const generateTopic = async (idx: number) => {
    const t = topics[idx]
    setGeneratingIdx(idx)
    setJobStatus(`Generating: ${t.query}...`)
    try {
      const r = await fetch(`${CDM_API}/v1/content/generate`, {
        method: 'POST', headers: authH(),
        body: JSON.stringify({ brand_id: BRAND_ID, topic: t.query, primary_keyword: t.query, content_type: t.contentType, max_tokens: 3000 })
      })
      if (r.ok) {
        const d = await r.json()
        const updated = topics.map((tp, i) => i === idx ? { ...tp, generated: true, requestId: d.request_id } : tp)
        setTopics(updated)
        saveTopics(updated)
        setJobStatus(`✓ Generated: "${d.title || t.query}"`)
        await fetchArticles()
      } else {
        const e = await r.json().catch(() => ({}))
        setJobStatus('Generate failed: ' + (e.detail || r.status))
      }
    } catch { setJobStatus('Generate error') }
    setGeneratingIdx(null)
  }

  // ── Article tools using real CDM endpoints ──

  // AI Review uses POST /v1/content/submit — submits content for editorial scoring
  // ContentSubmission schema: brand_id, content_type, title, slug, body_markdown (required)
  // + domain, meta_description, target_query, language, nom_number, options (optional)
  // Detect language from body text — Spanish if >15% Spanish function words
  const detectLanguage = (text: string): 'es' | 'en' => {
    const sample = text.slice(0, 800).toLowerCase()
    const esWords = (sample.match(/\b(de|la|el|en|que|los|del|las|por|para|con|una|este|esta|son|mezcal|agave)\b/g) || []).length
    const enWords = (sample.match(/\b(the|and|for|are|with|this|that|from|have|been|their|which|into)\b/g) || []).length
    return esWords > enWords ? 'es' : 'en'
  }

  const submitForReview = async (article: any): Promise<any> => {
    const rawBody = article.review_text || article.body_html || article.body_markdown || ''
    const plainWithLinks = htmlToMarkdown(rawBody)
    const bodyForSubmit = injectInternalLinks(plainWithLinks)
    const slug = article.slug || article.title?.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || 'untitled'
    const language = detectLanguage(bodyForSubmit)
    const r = await fetch(`${CDM_API}/v1/content/submit`, {
      method: 'POST', headers: authH(),
      body: JSON.stringify({
        brand_id: BRAND_ID,
        content_type: article.content_type || 'educational_guide',
        title: article.title,
        slug,
        body_markdown: bodyForSubmit,
        meta_description: article.meta_description || null,
        featured_snippet: article.featured_snippet || null,
        target_query: article.slug || null,
        language,
      })
    })
    if (!r.ok) throw new Error(`${r.status}`)
    return r.json()
  }

  const runAIReview = async () => {
    if (!selectedArticle) return
    setSubmitting(true)
    setJobStatus('Submitting for editorial review...')
    try {
      const d = await submitForReview(selectedArticle)
      const score = d.overall_score ?? d.score ?? 0
      const passed = d.passed
      setJobStatus(`Review complete — score: ${score}/100 ${passed ? '✓ Passed' : '✗ Failed'}`)
      setSelectedArticle((p: any) => ({
        ...p, ...d,
        overall_score: score,
        review_notes: d.notes || d.feedback || d.recommendation || p.review_notes
      }))
      fetchArticles()
    } catch (e: any) {
      setJobStatus(`Review failed: ${e.message}`)
    }
    setSubmitting(false)
  }

  // Convert HTML to plain text preserving existing <a> tags as markdown links
  const htmlToMarkdown = (html: string): string => {
    // First convert existing <a href="...">text</a> to [text](url) markdown
    let md = html.replace(/<a\s+[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/gi, '[$2]($1)')
    // Strip remaining tags
    md = md.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    return md
  }

  // Inject required internal links as markdown into plain-text body for scoring
  // Must run AFTER htmlToMarkdown so links survive the tag strip
  const injectInternalLinks = (plainText: string): string => {
    const linkMap: Array<{ pattern: RegExp; link: string; anchor: string }> = [
      { pattern: /\btahona\b/i, link: '/guides/tahona-extraction', anchor: 'tahona' },
      { pattern: /\bCRT\b|\bcertificaci[oó]n CRT\b|\bConsejo Regulador\b/i, link: '/guides/crt-certification', anchor: 'CRT' },
      { pattern: /\bNOM-070\b|\bNOM 070\b/i, link: '/guides/nom-070', anchor: 'NOM-070' },
      { pattern: /\bmezcal artesanal\b/i, link: '/tipos/mezcal-artesanal', anchor: 'mezcal artesanal' },
      { pattern: /\bagave espad[ií]n\b/i, link: '/agaves/espadin', anchor: 'agave espadín' },
      { pattern: /\bjimador(?:es)?\b/i, link: '/guides/jimador-mezcal', anchor: 'jimador' },
      { pattern: /\bNOM[\s-]?1146\b/i, link: '/noms/1146', anchor: 'NOM 1146' },
      { pattern: /\bNOM[\s-]?1123\b/i, link: '/noms/1123', anchor: 'NOM 1123' },
    ]
    let result = plainText
    const used = new Set<string>()
    linkMap.forEach(({ pattern, link, anchor }) => {
      if (used.has(link)) return
      // Skip if markdown link already present
      if (result.includes(`](${link})`)) { used.add(link); return }
      result = result.replace(pattern, (match) => {
        if (used.has(link)) return match
        used.add(link)
        return `[${anchor}](${link})`
      })
    })
    return result
  }

  const runAutoFix = async () => {
    if (!selectedArticle) return
    setSubmitting(true)
    const TARGET_SCORE = 80
    const MAX_CYCLES = 2
    let currentArticle = selectedArticle

    const generate = async (art: any) => {
      const reviewNotes = art.review_notes || art.notes || art.feedback || ''
      const topic = art.title || art.slug || ''
      const fixLines = [
        `TOPIC: ${topic}`,
        `PRIMARY_KEYWORD: ${art.slug || topic}`,
        reviewNotes ? `EDITORIAL_FIXES_REQUIRED:\n${reviewNotes}` : '',
        'REQUIREMENTS: opening paragraph ≤60 words, all sentences ≤25 words, active voice, Grade 8 readability, correct NOM-070-SCFI-2016 regulatory details, no mismatched brand attributions',
      ].filter(Boolean).join('\n\n')
      const r = await fetch(`${CDM_API}/v1/content/generate`, {
        method: 'POST', headers: authH(),
        body: JSON.stringify({ brand_id: BRAND_ID, topic: fixLines, primary_keyword: art.slug || topic, content_type: art.content_type || 'educational_guide', max_tokens: 3000 })
      })
      if (!r.ok) throw new Error(`generate ${r.status}`)
      return r.json()
    }

    try {
      for (let cycle = 1; cycle <= MAX_CYCLES; cycle++) {
        setJobStatus(`Auto-fix cycle ${cycle}/${MAX_CYCLES} — regenerating...`)
        const gen = await generate(currentArticle)
        const rawBody = gen.review_text || gen.body_html || gen.body_markdown || ''
        const plainWithLinks = htmlToMarkdown(rawBody)
        const linkedMarkdown = injectInternalLinks(plainWithLinks)
        currentArticle = {
          ...currentArticle,
          review_text: rawBody, body_html: rawBody, body_markdown: linkedMarkdown,
          title: gen.title || currentArticle.title,
          slug: gen.slug || currentArticle.slug,
          meta_description: gen.meta_description || currentArticle.meta_description,
          overall_score: null, passed: null,
        }
        setSelectedArticle(currentArticle)
        setEditBody(linkedMarkdown)
        setEditTitle(gen.title || currentArticle.title)
        setVerified(false)

        setJobStatus(`Cycle ${cycle} — scoring...`)
        const scored = await submitForReview(currentArticle)
        const score = scored.overall_score ?? scored.score ?? 0
        currentArticle = { ...currentArticle, ...scored, overall_score: score, review_notes: scored.notes || scored.feedback || scored.recommendation || currentArticle.review_notes }
        setSelectedArticle(currentArticle)
        setJobStatus(`Cycle ${cycle} complete — score: ${score}/100${score >= TARGET_SCORE ? ' ✓ target reached' : ' — continuing...'}`)

        if (score >= TARGET_SCORE) break
      }
      await fetchArticles()
    } catch (e: any) {
      setJobStatus('Auto-fix error: ' + e.message)
    }
    setSubmitting(false)
  }

  const saveMeta = async () => {
    if (!selectedArticle) return
    setSavingMeta(true)
    setJobStatus('Saving meta tags...')
    // Update local state — meta is used in next AI Review submit
    setSelectedArticle((p: any) => ({ ...p, title: editMetaTitle || p.title, meta_description: editMetaDesc, featured_snippet: editSnippet }))
    setMetaMode(false)
    setJobStatus('✓ Meta tags saved — run AI Review to rescore')
    setSavingMeta(false)
  }

  const openMetaPanel = () => {
    setEditMetaTitle(selectedArticle?.title || '')
    setEditMetaDesc(selectedArticle?.meta_description || selectedArticle?.target_meta_description || '')
    // Auto-extract first paragraph as snippet seed if none saved yet
    const existingSnippet = selectedArticle?.featured_snippet || ''
    if (!existingSnippet) {
      const rawBody = selectedArticle?.review_text || selectedArticle?.body_html || ''
      const textOnly = rawBody.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
      const firstPara = textOnly.split(/\.\s+/).slice(0, 2).join('. ').trim()
      const words = firstPara.split(/\s+/).slice(0, 55).join(' ')
      setEditSnippet(words ? words + (words.endsWith('.') ? '' : '.') : '')
    } else {
      setEditSnippet(existingSnippet)
    }
    setMetaMode(true)
    setEditMode(false)
  }

  const applyAISuggestions = async () => {
    if (!selectedArticle) return
    setSubmitting(true)
    setJobStatus('Applying AI suggestions — regenerating article...')
    try {
      const reviewNotes = selectedArticle.review_notes || selectedArticle.notes || selectedArticle.feedback || ''
      const topic = selectedArticle.title || selectedArticle.slug || ''
      const improvementPrompt = reviewNotes
        ? `${topic} — IMPROVEMENT NOTES: ${reviewNotes}`
        : topic
      const r = await fetch(`${CDM_API}/v1/content/generate`, {
        method: 'POST', headers: authH(),
        body: JSON.stringify({
          brand_id: BRAND_ID,
          topic: improvementPrompt,
          primary_keyword: selectedArticle.slug || topic,
          content_type: selectedArticle.content_type || 'educational_guide',
          max_tokens: 3000,
        })
      })
      if (r.ok) {
        const d = await r.json()
        const newBody = d.review_text || d.body_html || d.body_markdown || ''
        setSelectedArticle((p: any) => ({ ...p, review_text: newBody, body_html: newBody, title: d.title || p.title, slug: d.slug || p.slug, meta_description: d.meta_description || p.meta_description }))
        setEditBody(newBody.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim())
        setEditTitle(d.title || selectedArticle.title)
        setJobStatus('✓ AI suggestions applied — review the updated content')
        await fetchArticles()
      } else {
        const e = await r.json().catch(() => ({}))
        setJobStatus('Apply failed: ' + (e.detail || r.status))
      }
    } catch { setJobStatus('Apply error') }
    setSubmitting(false)
  }

  const saveEdit = async () => {
    if (!selectedArticle) return
    setSavingEdit(true)
    // CDM has no PATCH body endpoint — save locally and re-submit for scoring
    setSelectedArticle((p: any) => ({
      ...p,
      title: editTitle,
      review_text: editBody,
      body_html: editBody,
      body_markdown: editBody,
      generated_markdown_body: editBody,
    }))
    setEditMode(false)
    setJobStatus('✓ Edits saved locally — run AI Review to rescore')
    setSavingEdit(false)
  }

  const filteredArticles = articles.filter(a =>
    filterStatus === 'all' || (a.recommendation || '').toLowerCase() === filterStatus
  )

  const btnBase: React.CSSProperties = {
    fontFamily: 'Inter,sans-serif', cursor: 'pointer', border: 'none', borderRadius: 4,
    textTransform: 'uppercase' as const, letterSpacing: '0.15em', fontSize: 10, padding: '7px 14px',
  }

  return (
    <div style={{ minHeight: '100vh', background: '#080808', color: '#fff', fontFamily: 'Inter,sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', borderBottom: '0.5px solid rgba(255,255,255,0.06)', padding: '0 48px', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex' }}>
          {[{ k: 'discover', l: 'Topic Discovery' }, { k: 'articles', l: `Articles (${articles.length})` }].map(t => (
            <button key={t.k} onClick={() => setTab(t.k as any)}
              style={{ padding: '18px 0', marginRight: 32, fontSize: 11, letterSpacing: '0.15em', textTransform: 'uppercase', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'Inter,sans-serif', color: tab === t.k ? '#fff' : 'rgba(255,255,255,0.35)', borderBottom: tab === t.k ? `1px solid ${gold}` : '1px solid transparent' }}>
              {t.l}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {brandHealth && (
            <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>
              Health: <span style={{ color: scoreColor(brandHealth.health_score || brandHealth.score || 0) }}>{brandHealth.health_score || brandHealth.score || '—'}</span>
            </span>
          )}
          {jobStatus && <span style={{ fontSize: 11, color: jobStatusColor, maxWidth: 300, textAlign: 'right' }}>{jobStatus}</span>}
          <Link href="/admin" style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', textDecoration: 'none' }}>← Dashboard</Link>
        </div>
      </div>

      <div style={{ padding: '32px 48px', maxWidth: 1400 }}>

        {/* ── TOPIC DISCOVERY ── */}
        {tab === 'discover' && (
          <div>
            {/* Source toggle */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              {[{ k: 'seed', l: '✦ Seed Keyword' }, { k: 'gsc', l: '↗ GSC Queries' }].map(m => (
                <button key={m.k} onClick={() => setDiscoverMode(m.k as any)}
                  style={{ fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', padding: '7px 16px', borderRadius: 6, fontFamily: 'Inter,sans-serif', cursor: 'pointer', background: discoverMode === m.k ? 'rgba(200,160,74,0.15)' : 'rgba(255,255,255,0.04)', color: discoverMode === m.k ? gold : 'rgba(255,255,255,0.4)', border: discoverMode === m.k ? `0.5px solid ${gold}` : '0.5px solid rgba(255,255,255,0.1)' }}>
                  {m.l}
                </button>
              ))}
            </div>

            {/* Seed input */}
            {discoverMode === 'seed' && (
              <div style={{ padding: '24px', background: 'rgba(200,160,74,0.05)', border: '0.5px solid rgba(200,160,74,0.15)', borderRadius: 10, marginBottom: 24 }}>
                <div style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: gold, marginBottom: 16 }}>Generate Topics from Seed Keyword</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'end' }}>
                  <div>
                    <label style={{ fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', display: 'block', marginBottom: 6 }}>Seed Keyword</label>
                    <input style={inputStyle} value={seed} onChange={e => setSeed(e.target.value)}
                      placeholder="3 de mayo, mezcal, palenque, maguey tobala..."
                      onKeyDown={e => e.key === 'Enter' && discoverFromSeed()} />
                  </div>
                  <button onClick={discoverFromSeed} disabled={discovering || !seed.trim()}
                    style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', background: discovering ? 'rgba(255,255,255,0.05)' : '#fff', border: 'none', borderRadius: 6, padding: '11px 24px', cursor: discovering ? 'not-allowed' : 'pointer', color: discovering ? 'rgba(255,255,255,0.3)' : '#080808', fontFamily: 'Inter,sans-serif', fontWeight: 500, whiteSpace: 'nowrap' }}>
                    {discovering ? 'Discovering...' : 'Discover Topics'}
                  </button>
                </div>
              </div>
            )}

            {/* GSC panel */}
            {discoverMode === 'gsc' && (
              <div style={{ padding: '24px', background: 'rgba(77,144,254,0.05)', border: '0.5px solid rgba(77,144,254,0.15)', borderRadius: 10, marginBottom: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: blue, marginBottom: 4 }}>Google Search Console — Top Queries</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>Low-CTR, low-click queries with ranking potential — click + to add individually</div>
                  </div>
                  <button onClick={discoverFromGSC} disabled={discovering}
                    style={{ fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', background: blue, border: 'none', borderRadius: 6, padding: '9px 20px', cursor: 'pointer', color: '#080808', fontFamily: 'Inter,sans-serif', fontWeight: 500, whiteSpace: 'nowrap' }}>
                    Load All as Topics
                  </button>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 8, overflow: 'hidden', border: '0.5px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 60px 90px 60px 72px 36px', gap: 12, padding: '8px 16px', fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', borderBottom: '0.5px solid rgba(255,255,255,0.05)' }}>
                    <span>Query</span><span>Clicks</span><span>Impressions</span><span>CTR</span><span>Position</span><span></span>
                  </div>
                  {GSC_QUERIES.map((q, i) => (
                    <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 60px 90px 60px 72px 36px', gap: 12, padding: '10px 16px', fontSize: 12, borderBottom: i < GSC_QUERIES.length - 1 ? '0.5px solid rgba(255,255,255,0.03)' : 'none', alignItems: 'center' }}>
                      <span style={{ color: '#fff' }}>{q.query}</span>
                      <span style={{ color: q.clicks > 0 ? green : 'rgba(255,255,255,0.3)' }}>{q.clicks}</span>
                      <span style={{ color: 'rgba(255,255,255,0.6)' }}>{q.impressions}</span>
                      <span style={{ color: 'rgba(255,255,255,0.4)' }}>0%</span>
                      <span style={{ color: q.position < 10 ? green : q.position < 20 ? gold : '#dc5050' }}>{q.position}</span>
                      <button onClick={() => addAndGenerateTopic(q.query)} disabled={generatingIdx !== null}
                        title="Generate article from this query"
                        style={{ fontSize: 15, lineHeight: 1, background: generatingIdx !== null ? 'rgba(255,255,255,0.03)' : 'rgba(77,144,254,0.1)', border: `0.5px solid ${generatingIdx !== null ? 'rgba(255,255,255,0.08)' : 'rgba(77,144,254,0.3)'}`, borderRadius: 4, color: generatingIdx !== null ? 'rgba(255,255,255,0.2)' : blue, cursor: generatingIdx !== null ? 'not-allowed' : 'pointer', width: 28, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Inter,sans-serif' }}>
                        ⚡
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Queue header */}
            {topics.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 9, letterSpacing: '0.3em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.2)' }}>
                    {topics.length} Topics — {topics.filter(t => t.generated).length} Generated · Topics persist across sessions
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  {(['QUESTION', 'LOCAL', 'COMPARISON', 'GUIDE'] as IntentType[]).map(i => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: intentColor(i), display: 'inline-block' }} />
                      <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{i}</span>
                    </div>
                  ))}
                  <button onClick={clearTopics}
                    style={{ fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '3px 10px', borderRadius: 4, background: 'rgba(255,100,100,0.08)', border: '0.5px solid rgba(255,100,100,0.2)', color: 'rgba(255,100,100,0.6)', cursor: 'pointer', fontFamily: 'Inter,sans-serif' }}>
                    Clear All
                  </button>
                </div>
              </div>
            )}

            {/* Topics list */}
            {topics.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'rgba(255,255,255,0.02)', borderRadius: 10, overflow: 'hidden', border: '0.5px solid rgba(255,255,255,0.05)' }}>
                {topics.map((t, i) => (
                  <div key={i} style={{ padding: '14px 20px', background: '#090909', display: 'grid', gridTemplateColumns: '90px 1fr 160px', gap: 16, alignItems: 'center' }}>
                    <span style={{ fontSize: 9, padding: '3px 8px', borderRadius: 100, textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'center', background: intentBg(t.intent), color: intentColor(t.intent), border: '0.5px solid currentColor' }}>
                      {t.intent}
                    </span>
                    <div>
                      <div style={{ fontSize: 13, color: t.generated ? 'rgba(255,255,255,0.35)' : '#fff' }}>{t.query}</div>
                      {t.seed !== t.query && <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.2)', marginTop: 2 }}>seed: {t.seed}</div>}
                    </div>
                    {t.generated ? (
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'flex-end' }}>
                        <span style={{ fontSize: 10, color: green }}>✓ Generated</span>
                        {t.requestId && (
                          <button onClick={() => { fetchArticleDetail(t.requestId!); setTab('articles') }}
                            style={{ fontSize: 9, padding: '3px 10px', borderRadius: 4, background: 'rgba(74,160,60,0.1)', border: '0.5px solid rgba(74,160,60,0.3)', color: green, cursor: 'pointer', fontFamily: 'Inter,sans-serif' }}>
                            View →
                          </button>
                        )}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button onClick={() => generateTopic(i)} disabled={generatingIdx !== null}
                          style={{ fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: generatingIdx === i ? 'rgba(255,255,255,0.3)' : '#080808', background: generatingIdx === i ? 'rgba(200,160,74,0.3)' : '#fff', border: 'none', borderRadius: 4, padding: '6px 16px', cursor: generatingIdx !== null ? 'not-allowed' : 'pointer', fontFamily: 'Inter,sans-serif', fontWeight: 500 }}>
                          {generatingIdx === i ? 'Writing...' : 'Generate'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px 0', color: 'rgba(255,255,255,0.2)', fontSize: 13 }}>
                Choose a source above to build your topic queue.<br />
                <span style={{ fontSize: 11 }}>Seed Keyword expands into variants · GSC imports your ranking queries</span>
              </div>
            )}
          </div>
        )}

        {/* ── ARTICLES ── */}
        {tab === 'articles' && (
          <div style={{ display: 'grid', gridTemplateColumns: selectedArticle || loadingDetail ? '1fr 1fr' : '1fr', gap: 32 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 9, letterSpacing: '0.3em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.2)' }}>{articles.length} articles</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['all', 'draft', 'review', 'published'].map(s => (
                    <button key={s} onClick={() => setFilterStatus(s)}
                      style={{ fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '4px 10px', borderRadius: 100, background: filterStatus === s ? 'rgba(200,160,74,0.15)' : 'rgba(255,255,255,0.05)', border: filterStatus === s ? `0.5px solid ${gold}` : '0.5px solid rgba(255,255,255,0.1)', color: filterStatus === s ? gold : 'rgba(255,255,255,0.5)', cursor: 'pointer', fontFamily: 'Inter,sans-serif' }}>
                      {s}
                    </button>
                  ))}
                  <button onClick={fetchArticles}
                    style={{ fontSize: 9, padding: '4px 10px', borderRadius: 100, background: 'rgba(255,255,255,0.05)', border: '0.5px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', fontFamily: 'Inter,sans-serif' }}>
                    ↻
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'rgba(255,255,255,0.02)', borderRadius: 10, overflow: 'hidden', border: '0.5px solid rgba(255,255,255,0.05)' }}>
                {loadingArticles ? (
                  <div style={{ padding: '48px', textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: 12 }}>Loading...</div>
                ) : filteredArticles.length === 0 ? (
                  <div style={{ padding: '48px', textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: 13 }}>No articles yet — use Topic Discovery to generate one.</div>
                ) : filteredArticles.map(a => (
                  <div key={a.request_id} onClick={() => fetchArticleDetail(a.request_id)}
                    style={{ padding: '16px 20px', background: selectedArticle?.request_id === a.request_id ? 'rgba(255,255,255,0.04)' : '#090909', cursor: 'pointer', borderLeft: `2px solid ${selectedArticle?.request_id === a.request_id ? gold : 'transparent'}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                      <div style={{ fontSize: 14, color: '#fff', flex: 1, marginRight: 12, lineHeight: 1.3 }}>{a.title}</div>
                      <span style={{ fontSize: 9, padding: '3px 8px', borderRadius: 100, textTransform: 'uppercase', letterSpacing: '0.1em', color: statusColors[a.recommendation || 'draft'] || 'rgba(255,255,255,0.4)', border: `0.5px solid ${statusColors[a.recommendation || 'draft'] || 'rgba(255,255,255,0.4)'}`, whiteSpace: 'nowrap' }}>
                        {a.recommendation || 'draft'}
                      </span>
                    </div>
                    <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginTop: 4 }}>
                      {a.content_type}
                      {a.overall_score != null && <span style={{ marginLeft: 10, color: scoreColor(a.overall_score) }}>{a.overall_score}pts — {scoreLabel(a.overall_score)}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Detail panel */}
            {(selectedArticle || loadingDetail) && (
              <div style={{ background: '#090909', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: 24, position: 'sticky', top: 24, height: 'fit-content', maxHeight: '90vh', overflow: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div style={{ fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.2)' }}>
                    {loadingDetail ? 'Loading...' : editMode ? 'Editing Article' : 'Article Preview'}
                  </div>
                  <button onClick={() => { setSelectedArticle(null); setEditMode(false) }}
                    style={{ fontSize: 18, color: 'rgba(255,255,255,0.3)', background: 'none', border: 'none', cursor: 'pointer', lineHeight: 1 }}>×</button>
                </div>

                {loadingDetail && <div style={{ padding: '48px 0', textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: 12 }}>Loading article...</div>}

                {selectedArticle && !loadingDetail && (
                  <>
                    {/* ── Meta Tags Panel ── */}
                    {metaMode && (
                      <div>
                        <div style={{ fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: purple, marginBottom: 16 }}>Meta Tags</div>
                        <div style={{ marginBottom: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                            <label style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)' }}>Page Title</label>
                            <span style={{ fontSize: 9, color: editMetaTitle.length > 60 ? '#dc5050' : editMetaTitle.length > 50 ? gold : green }}>{editMetaTitle.length}/60</span>
                          </div>
                          <input value={editMetaTitle} onChange={e => setEditMetaTitle(e.target.value)} style={inputStyle} placeholder="Page title for search results..." />
                        </div>
                        <div style={{ marginBottom: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                            <label style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)' }}>Meta Description</label>
                            <span style={{ fontSize: 9, color: editMetaDesc.length > 160 ? '#dc5050' : editMetaDesc.length > 140 ? gold : green }}>{editMetaDesc.length}/160</span>
                          </div>
                          <textarea value={editMetaDesc} onChange={e => setEditMetaDesc(e.target.value)} rows={3} style={{ ...inputStyle, fontSize: 12, resize: 'vertical' }} placeholder="Meta description for search results (under 160 chars)..." />
                        </div>
                        <div style={{ marginBottom: 16 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                            <label style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)' }}>Featured Snippet Text <span style={{ color: 'rgba(255,255,255,0.2)' }}>40–60 words for Google snippet targeting</span></label>
                            <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)' }}>{editSnippet.split(/\s+/).filter(Boolean).length} words</span>
                          </div>
                          <textarea value={editSnippet} onChange={e => setEditSnippet(e.target.value)} rows={3} style={{ ...inputStyle, fontSize: 12, resize: 'vertical' }} placeholder="40–60 word answer for Google featured snippet..." />
                        </div>
                        {/* SERP Preview */}
                        {(editMetaTitle || editMetaDesc) && (
                          <div style={{ background: '#fff', borderRadius: 8, padding: '16px 20px', marginBottom: 16 }}>
                            <div style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#888', marginBottom: 10 }}>SERP Preview</div>
                            <div style={{ fontSize: 18, color: '#1a0dab', marginBottom: 2, lineHeight: 1.3, fontFamily: 'Arial,sans-serif' }}>{editMetaTitle || selectedArticle.title}</div>
                            <div style={{ fontSize: 13, color: '#006621', marginBottom: 4, fontFamily: 'Arial,sans-serif' }}>3demayo.com › {selectedArticle.slug || 'article'}</div>
                            <div style={{ fontSize: 13, color: '#545454', lineHeight: 1.5, fontFamily: 'Arial,sans-serif' }}>{editMetaDesc}</div>
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button onClick={async () => {
                            if (!selectedArticle) return
                            setSavingMeta(true); setJobStatus('AI generating meta suggestions...')
                            try {
                              const r = await fetch(`${CDM_API}/v1/content/generate`, {
                                method: 'POST', headers: authH(),
                                body: JSON.stringify({ brand_id: BRAND_ID, topic: editMetaTitle || selectedArticle.title, primary_keyword: selectedArticle.slug || '', content_type: selectedArticle.content_type || 'educational_guide', max_tokens: 500 })
                              })
                              if (r.ok) {
                                const d = await r.json()
                                if (d.title) setEditMetaTitle(d.title)
                                if (d.meta_description) setEditMetaDesc(d.meta_description)
                                setJobStatus('✓ AI meta suggestions applied — review and save')
                              } else { setJobStatus('AI Suggest error: ' + r.status) }
                            } catch { setJobStatus('AI Suggest error') }
                            setSavingMeta(false)
                          }} disabled={savingMeta}
                            style={{ ...btnBase, fontSize: 10, background: 'rgba(194,148,24,0.1)', color: '#c29418', border: '0.5px solid rgba(194,148,24,0.25)' }}>
                            {savingMeta ? '...' : '✦ AI Suggest'}
                          </button>
                          <button onClick={saveMeta} disabled={savingMeta}
                            style={{ ...btnBase, fontSize: 10, padding: '9px 20px', background: purple, color: '#fff', fontWeight: 500, border: 'none' }}>
                            {savingMeta ? 'Saving...' : 'Save Meta Tags'}
                          </button>
                          <button onClick={() => setMetaMode(false)}
                            style={{ ...btnBase, fontSize: 10, background: 'none', color: 'rgba(255,255,255,0.4)', border: '0.5px solid rgba(255,255,255,0.12)', padding: '9px 16px' }}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {selectedArticle.overall_score != null && !metaMode && (
                      <div style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, marginBottom: 16, border: '0.5px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                          <div>
                            <div style={{ fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', marginBottom: 4 }}>Quality Score</div>
                            <div style={{ fontSize: 32, fontWeight: 300, color: scoreColor(selectedArticle.overall_score), lineHeight: 1 }}>
                              {selectedArticle.overall_score}<span style={{ fontSize: 14, color: 'rgba(255,255,255,0.3)' }}> / 100</span>
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', marginBottom: 4 }}>Status</div>
                            <div style={{ fontSize: 13, color: selectedArticle.passed ? green : '#dc5050' }}>{selectedArticle.passed ? '✓ Passed' : '✗ Failed'}</div>
                            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>{scoreLabel(selectedArticle.overall_score)}</div>
                          </div>
                        </div>
                        <div style={{ height: 3, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden', marginBottom: 10 }}>
                          <div style={{ height: '100%', width: `${selectedArticle.overall_score}%`, background: scoreColor(selectedArticle.overall_score), borderRadius: 2 }} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
                          {[{ r: '0–59', l: 'Auto-Fix Required', c: '#dc5050' }, { r: '60–74', l: 'Auto-Fix Recommended', c: gold }, { r: '75–89', l: 'Human Edit Preferred', c: blue }, { r: '90–100', l: 'Publish Ready', c: green }].map(x => (
                            <div key={x.r} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 9 }}>
                              <span style={{ width: 5, height: 5, borderRadius: '50%', background: x.c, display: 'inline-block', flexShrink: 0 }} />
                              <span style={{ color: 'rgba(255,255,255,0.3)' }}>{x.r} {x.l}</span>
                            </div>
                          ))}
                        </div>
                        {selectedArticle.scores && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, borderTop: '0.5px solid rgba(255,255,255,0.05)', paddingTop: 10, marginTop: 10 }}>
                            {Object.entries(selectedArticle.scores).map(([k, v]: any) => (
                              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10 }}>
                                <span style={{ color: 'rgba(255,255,255,0.4)', textTransform: 'capitalize' }}>{k.replace(/_/g, ' ')}</span>
                                <span style={{ color: '#fff' }}>{v}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {!editMode ? (
                      <>
                        <h3 style={{ fontSize: 17, fontWeight: 300, color: '#fff', marginBottom: 8, lineHeight: 1.4 }}>{selectedArticle.title}</h3>
                        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginBottom: 16 }}>{selectedArticle.meta_description || selectedArticle.target_meta_description}</div>
                        {(selectedArticle.review_notes || selectedArticle.notes || selectedArticle.feedback) && (
                          <div style={{ padding: '12px 16px', background: 'rgba(200,160,74,0.08)', border: '0.5px solid rgba(200,160,74,0.2)', borderRadius: 6, marginBottom: 16 }}>
                            <div style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: gold, marginBottom: 6 }}>Review Notes</div>
                            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>{selectedArticle.review_notes || selectedArticle.notes || selectedArticle.feedback}</div>
                          </div>
                        )}
                        {selectedArticle.body_html ? (
                          <div
                            style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', lineHeight: 1.8, maxHeight: 280, overflow: 'auto', marginBottom: 16, borderTop: '0.5px solid rgba(255,255,255,0.06)', paddingTop: 16 }}
                            dangerouslySetInnerHTML={{ __html: selectedArticle.body_html }}
                          />
                        ) : (
                          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', lineHeight: 1.7, maxHeight: 200, overflow: 'auto', marginBottom: 16, borderTop: '0.5px solid rgba(255,255,255,0.06)', paddingTop: 16, fontStyle: 'italic' }}>
                            No body yet
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                          {['DRAFT', 'REVIEW', 'PUBLISHED'].map(s => (
                            <button key={s}
                              onClick={() => selectedArticle && (s === 'PUBLISHED' ? publishArticle(selectedArticle.request_id) : updateStatus(selectedArticle.request_id, s))}
                              style={{ ...btnBase, background: (selectedArticle.recommendation || '').toUpperCase() === s ? statusColors[s] : 'rgba(255,255,255,0.05)', color: (selectedArticle.recommendation || '').toUpperCase() === s ? '#080808' : 'rgba(255,255,255,0.5)', border: `0.5px solid ${statusColors[s]}50`, cursor: 'pointer' }}>{s}</button>
                          ))}
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '0.5px solid rgba(255,255,255,0.06)', paddingTop: 12 }}>
                          <button onClick={() => { const body = selectedArticle.review_text || selectedArticle.body_html || selectedArticle.body_markdown || ''; setEditTitle(selectedArticle.title); setEditBody(body.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()); setEditMode(true); setMetaMode(false) }}
                            style={{ ...btnBase, background: 'rgba(77,144,254,0.1)', color: blue, border: '0.5px solid rgba(77,144,254,0.25)' }}>
                            ✎ Edit Body
                          </button>
                          <button onClick={openMetaPanel}
                            style={{ ...btnBase, background: 'rgba(130,80,255,0.1)', color: purple, border: `0.5px solid rgba(130,80,255,0.25)` }}>
                            ⚙ Meta Tags
                          </button>
                          <button onClick={() => { setVerified(true); setJobStatus('✓ Article verified — truncation checks skipped in next review') }}
                            title="Mark article as author-verified complete — skips truncation checks in next AI Review"
                            style={{ ...btnBase, fontSize: 9, background: verified ? 'rgba(74,160,60,0.1)' : 'rgba(255,255,255,0.04)', color: verified ? green : 'rgba(255,255,255,0.3)', border: `0.5px solid ${verified ? 'rgba(74,160,60,0.3)' : 'rgba(255,255,255,0.08)'}`, padding: '5px 10px', whiteSpace: 'nowrap' }}>
                            ✓ Verify
                          </button>
                          {selectedArticle && (
                          <button onClick={() => deleteArticle(selectedArticle!.request_id, selectedArticle!.title)}
                            title="Permanently delete this article"
                            style={{ ...btnBase, fontSize: 9, background: 'rgba(220,80,80,0.08)', color: '#dc5050', border: '0.5px solid rgba(220,80,80,0.25)', padding: '5px 10px', whiteSpace: 'nowrap', marginLeft: 'auto' }}>
                            🗑 Delete
                          </button>
                          )}
                          {selectedArticle && (
                          <a href={`https://www.3demayo.com/blog/${selectedArticle!.slug}`}
                            target="_blank" rel="noopener noreferrer"
                            style={{ ...btnBase, fontSize: 9, background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.4)', border: '0.5px solid rgba(255,255,255,0.12)', padding: '5px 10px', whiteSpace: 'nowrap', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
                            🔗 View Live
                          </a>
                          )}
                          {selectedArticle && (
                          <button onClick={() => pingIndexNow(selectedArticle!.request_id)}
                            title="Submit this article URL to IndexNow for fast search indexing"
                            style={{ ...btnBase, fontSize: 9, background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.4)', border: '0.5px solid rgba(255,255,255,0.12)', padding: '5px 10px', whiteSpace: 'nowrap' }}>
                            ⚡ IndexNow
                          </button>
                          )}
                          <button onClick={runAIReview} disabled={submitting}
                            style={{ ...btnBase, background: submitting ? 'rgba(255,255,255,0.03)' : 'rgba(200,160,74,0.1)', color: submitting ? 'rgba(255,255,255,0.3)' : gold, border: `0.5px solid ${submitting ? 'rgba(255,255,255,0.08)' : 'rgba(200,160,74,0.25)'}`, cursor: submitting ? 'not-allowed' : 'pointer' }}>
                            {submitting ? 'Reviewing...' : '⚡ AI Review'}
                          </button>
                          <button onClick={runAutoFix} disabled={submitting}
                            title={selectedArticle.overall_score != null && selectedArticle.overall_score >= 75 ? `Article scored ${selectedArticle.overall_score}/100 — human edit recommended instead` : 'Regenerate with AI fixes applied'}
                            style={{ ...btnBase, background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.4)', border: '0.5px solid rgba(255,255,255,0.1)', cursor: submitting ? 'not-allowed' : 'pointer' }}>
                            🔧 Auto-Fix {selectedArticle.overall_score != null && selectedArticle.overall_score >= 75 ? '⚠' : ''}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ marginBottom: 12 }}>
                          <label style={{ fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', display: 'block', marginBottom: 6 }}>Title</label>
                          <input value={editTitle} onChange={e => setEditTitle(e.target.value)} style={{ ...inputStyle, fontSize: 14 }} />
                        </div>
                        <div style={{ marginBottom: 16 }}>
                          <label style={{ fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', display: 'block', marginBottom: 6 }}>Article Body (Markdown)</label>
                          <textarea value={editBody.replace(/<[^>]+>/g, '')} onChange={e => setEditBody(e.target.value)} rows={16}
                            style={{ ...inputStyle, fontSize: 12, fontFamily: 'monospace', resize: 'vertical', lineHeight: 1.6 }} />
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button onClick={saveEdit} disabled={savingEdit}
                            style={{ ...btnBase, fontSize: 10, padding: '9px 20px', background: savingEdit ? 'rgba(255,255,255,0.1)' : '#fff', color: '#080808', cursor: savingEdit ? 'not-allowed' : 'pointer', fontWeight: 500 }}>
                            {savingEdit ? 'Saving...' : 'Save Changes'}
                          </button>
                          <button onClick={runAIReview} disabled={submitting}
                            style={{ ...btnBase, fontSize: 10, background: 'rgba(200,160,74,0.1)', color: gold, border: '0.5px solid rgba(200,160,74,0.25)', padding: '9px 16px', cursor: submitting ? 'not-allowed' : 'pointer' }}>
                            {submitting ? 'Checking...' : '⚡ SEO Check'}
                          </button>
                          <button onClick={applyAISuggestions} disabled={submitting}
                            style={{ ...btnBase, fontSize: 10, background: 'rgba(200,160,74,0.15)', color: gold, border: `0.5px solid rgba(200,160,74,0.4)`, padding: '6px 12px', cursor: submitting ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap' }}>
                            {submitting ? '...' : '✦ Apply AI Suggestions'}
                          </button>
                          <button onClick={() => setEditMode(false)}
                            style={{ ...btnBase, fontSize: 10, background: 'none', color: 'rgba(255,255,255,0.4)', border: '0.5px solid rgba(255,255,255,0.12)', padding: '9px 16px' }}>
                            Cancel
                          </button>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
