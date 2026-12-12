// Turns a research lead's AI findings into a pre-filled Contacts form. Pure functions, no network.
export interface Finding { field: string; value: string; quote: string; source_url: string; verified: boolean }
export interface FormFields { invite_hook_es: string; invite_hook_en: string; owner_name: string; contact_email: string; whatsapp: string; instagram_handle: string; facebook_url: string; contact_source: string; notes: string }

export const APPLY_FIELDS: Record<string, string> = {
  owner_name: "Person", contact_email: "Email", whatsapp: "WhatsApp", instagram_handle: "Instagram",
  facebook_url: "Facebook", linkedin_url: "LinkedIn", website: "Website",
}

// Combine the Claude and Gemini passes, de-duplicated, verified findings first.
export function mergeFindings(enrichment: any): Finding[] {
  const out: Finding[] = []
  for (const pass of [enrichment?.anthropic, enrichment?.gemini]) {
    for (const f of pass?.findings || []) {
      if (!f || typeof f.field !== "string" || typeof f.value !== "string") continue
      const i = out.findIndex(o => o.field === f.field && o.value.toLowerCase() === f.value.toLowerCase())
      if (i === -1) out.push(f)
      else if (f.verified && !out[i].verified) out[i] = f
    }
  }
  return out.sort((a, b) => Number(!!b.verified) - Number(!!a.verified))
}

// Only verified values are placed in the form. Everything else stays a suggestion the admin clicks.
export function buildPrefill(findings: Finding[], leadId: number, base: FormFields): FormFields {
  const first = (field: string) => findings.find(f => f.field === field && f.verified)?.value || ""
  const hook = findings.find(f => f.field === "story_hook" && f.verified)
  const hasContact = ["contact_email", "whatsapp", "instagram_handle", "facebook_url"].some(k => first(k))
  return {
    ...base,
    contact_email: first("contact_email"), whatsapp: first("whatsapp"),
    instagram_handle: first("instagram_handle"), facebook_url: first("facebook_url"),
    contact_source: hasContact ? "business_website" : base.contact_source,
    notes: `From research lead #${leadId}.` + (hook ? `\nStory hook: ${hook.value}` : ""),
  }
}

// What happens when the admin clicks one suggestion chip.
export function applyFinding(form: FormFields, f: Finding): FormFields {
  if (f.field === "owner_name") {
    const cur = form.owner_name.split(",").map(s => s.trim()).filter(Boolean)
    if (cur.some(c => c.toLowerCase() === f.value.toLowerCase())) return form
    return { ...form, owner_name: [...cur, f.value].join(", ") }
  }
  if (f.field === "contact_email" || f.field === "whatsapp" || f.field === "instagram_handle" || f.field === "facebook_url") return { ...form, [f.field]: f.value }
  if (f.field === "linkedin_url" || f.field === "website") {
    const line = `${f.field === "website" ? "Website" : "LinkedIn"}: ${f.value}`
    if (form.notes.includes(line)) return form
    return { ...form, notes: form.notes ? form.notes + "\n" + line : line }
  }
  return form
}
