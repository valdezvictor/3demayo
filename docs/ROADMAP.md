# 3deMayo Roadmap (reorganized 2026-12-17)

Where things stand, what we borrow from 24dejulio and NexaBuilder, and the order to build it. Items marked (borrow) already exist in one of your other projects; I read their admin code on 2026-12-17 and list what to reuse.

## Built and live: see docs/FEATURES.md (the current inventory). The list below is the older snapshot from 2026-12-17.
- Registry: palenques, maestras, verification levels, basic vs full profile, duplicate handling, Sistema-Producto lead queue (272 leads).
- Admin (password fallback + magic link): Articles, Productores, Contacts (private), Research Leads (AI enrich, create listing, paste text), Brands, SEO Overview.
- Brands: public /marcas pages, palenque links by level, expressions with permissioned images, "fill from website" AI.
- Members: free email sign-up by magic link (SES, verified domain), outbound links on brand pages gated to members, newsletter opt-in separate.

## Phase A: Members portal (next, builds on what exists)
1. /cuenta: signed-in member page (email, newsletter on/off, sign out, delete my account).
2. Saved lists: favorite palenques/brands/maestras ("My shelf") (borrow: 24dejulio wishlist + tasting journal).
3. Member header state: show "Mi cuenta" instead of sign-in; open the join popup from palenque pages too.
4. Gate rules: outbound links on palenque pages gated the same way; keep core registry pages public and indexable.
5. Admin: Members screen (count, verified, newsletter, export CSV, remove on request) (borrow: 24dejulio admin/users).
6. Newsletter send tool with unsubscribe link and send log (borrow: 24dejulio admin/newsletter + digest confirmed flow; SES already set).

## Phase B: Producer claim flow (the registry's core promise)
1. /register AI flow: producer pastes site or NOM; fuzzy-match to facilities; bilingual narrative draft (reuse enrich + brand-from-website).
2. Claims review queue in admin (migration 001 tables exist, nothing reviews them yet): approve, ask for more, reject.
3. Producer sign-in by magic link (same token system, purpose "producer"), edit own listing, set limited/basic profile, upload permissioned images.
4. Producer outreach: invite templates exist; add send-through-SES with reply-to hola@ and do_not_contact respected.

## Phase C: Admin tools to borrow (ranked by value for 3deMayo)
From 24dejulio (admin: cms, editorial, guides, newsletter, noms, seo, users, visitors):
1. Editorial standard + 0-100 article quality score and AI review (admin/editorial, 388 lines): reuse for Dia de los Muertos and region/NOM articles. (borrow, high)
2. Visitors analytics (admin/visitors): who visits, from where, which brand pages (privacy-friendly, no PII beyond members). (borrow, high)
3. SEO engine + JSON-LD injection: structured data for palenque and brand pages (Organization, Product for expressions). (borrow, high)
4. NOM explorer pages: registry already has NOM data; link palenques to NOM detail. (borrow, medium)
5. Guides admin, CMS pages: for /about, /documental, region guides. (borrow, medium)
From NexaBuilder (admin console: feature flags, system health, metrics, attribution/UTM builder, SEO AI dashboard, CRM, editorial):
1. System health page: build status, disk, DB size, last backup, SES status, error counts. (borrow, high; cheap and prevents surprises like today's missing dependency)
2. Feature flags: turn the member gate, AI tools, signup on/off without deploy. (borrow, medium)
3. Attribution + UTM link builder: track which outreach emails and posts bring producers and members. (borrow, medium)
4. CRM view over Contacts (pipeline stages: invited, replied, claimed, verified). (borrow, medium; we already have contacts + leads)
5. Metrics/KPI cards on the admin home: listings by level, leads by status, members, claims waiting. (borrow, high; admin home is empty now)
Do NOT borrow: routing engine, escrow, financing, bids (contractor marketplace, not relevant).

## Phase D: Public site
1. Homepage upgrade: live stats, featured maestras, search-by-brand box, dual CTA (find / register).
2. /about and /documental (need your content).
3. English parity audit (/en pages), sitemap and hreflang check.
4. Brand and palenque JSON-LD and social share images.

## Phase E: Data quality and trust (keep running alongside)
- Registry cleanup leftovers: ~11 suspected duplicate pairs, held ids, 13 listings missing methods, Cortes/Búho held.
- Verify Don Mateo NOM-070 with the producer; oven-type field; vocabulary items.
- Per-link review dates ("last checked") and a monthly stale-link report.
- Oaxaca single-brand queue (59) when ready.

## Housekeeping (yours)
- Keep the generated admin password file safe; delete old password notes; delete two RDS snapshots after a few days; drop facilities_vocab_backup_20261210 in a couple of weeks.
- Upgrade Next.js 14.2.5 (security advisory shown in build output) soon, as its own change with a rollback snapshot.

## Suggested order
1. Members portal (Phase A 1-5) — small, you have the foundation.
2. Admin home metrics + system health (Phase C) — one session, high safety value.
3. Producer claim flow (Phase B) — the main product.
4. Newsletter send tool, visitors analytics, JSON-LD.
5. Homepage, about, documental when content is ready.
6. Next.js upgrade between phases.

## Status update 2026-12-24
Done since this was written: members portal (Phase A 1-5), newsletter send tool (A6), admin Overview with system health (Phase C), brand and palenque owner claim flows with admin review (Phase B 2-3, built for brands and palenques), JSON-LD, homepage search, About page trust section, admin sign-out and 8-hour session.
Next: collective page for associations (after the Mujeres del Mezcal call), producer AI registration flow, visitors analytics, English parity, Next.js security upgrade, feature flags.
