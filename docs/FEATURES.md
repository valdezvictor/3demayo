# 3deMayo: what is built (inventory, 2026-12-24)

Read this before building anything new, so nothing already built is rebuilt or overwritten. Update it in the same commit as any new feature.
Repo: valdezvictor/3demayo (private, branch master). Next.js 14.2.5 App Router, output standalone, PM2 app `3demayo-web` on port 3003, EC2 `i-0bea4767802cff93b` (us-west-1, /opt/3demayo/web). Postgres: RDS `cv-prod-db`, database `cafevivo_prod` (shared with cafevivo). Email: Amazon SES (`lib/email.ts`). Next migration number: **022**.

## Who can sign in (three separate sessions, magic link by email, no passwords)
| Who | Page | Cookie | Length | Lives in |
|---|---|---|---|---|
| Admin | /admin (password fallback or magic link, ADMIN_EMAILS) | dm_admin_session | 8 hours | lib/adminAuth.ts |
| Member (free account) | /login, /register | dm_member (+ flag dm_in) | 180 days | lib/member.ts |
| Brand or palenque owner | /login (owner tab), /mi-marca, /mi-palenque | dm_owner (+ flag dm_in) | 30 days | lib/owner.ts |
Magic links: /api/auth/request and /auth/verify; tokens 15 min, single use, hashed (table login_tokens). The link page only shows a button, so mail scanners cannot use it up.

## Public site
- Registry: /palenques, /palenques/[slug] (outbound website and map links are for members only), /maestras (force-dynamic), /regiones, /agaves, /silvestre, /guardianes, /palenques-poblanos, /gastronomy, /cocktails, /blog, /documental (placeholder), /about (includes "How we work"), /for-restaurants, /legal.
- Brands: /marcas, /marcas/[slug] (descriptions, palenque links by level, expressions with permissioned photos). Brand and palenque pages carry JSON-LD (no private links in it).
- Home: search box (brand, palenque, maestro) on / and /en. Top nav is four dropdowns (Registro, Mesa, Agave, Historias). English mirror under /en/*.
- Members: /cuenta (newsletter on/off, saved shelf, delete account), SaveButton on palenque and brand pages.
- Owners: /mi-marca (edit brand, expressions, photos) and /mi-palenque (description, agaves, website, phone). Every change waits for admin approval.
- Claims: "¿Es tu marca?" box + /reclamar-marca; "¿Es tu palenque?" + /reclamar-palenque. Automatic checks (lib/claimCheck.ts) are a hint, a person decides.
- Opt-outs: /baja (invite emails, adds the address to the suppression list), /boletin/baja (newsletter only).

## Admin screens (sidebar)
Overview (/admin: waiting counts, registry, leads, outreach, members, server and config health) · Articles · Productores · Contacts (private) · Research Leads (AI enrich, create listing, paste text) · Brands (incl. owners, private contact fields) · Brand Contacts (import CSV, add one, Make owner, **Invite… email with preview**, stages) · Brand Claims (ownership requests for brands and palenques, brand edits, palenque edits, palenque owners) · Members (list, CSV, delete) · **Newsletter** (/admin/send-newsletter: compose, preview, test, send, past sends) · SEO Overview.
Also present, not in the sidebar: /admin/newsletter (older: publish toggles for articles and cocktails, subscriber list), /admin/agaves, /admin/maestras, /admin/palenques, /admin/leads, /admin/visitantes.
**Do not overwrite:** /admin/newsletter and /api/admin/newsletter (older, still used) are different from /admin/send-newsletter and /api/admin/newsletter-send (the send tool).

## Email we send (all through SES, from noreply@3demayo.com, replies to hola@3demayo.com)
1. Sign-in links (members, owners, admin).
2. Approval notices when an ownership request is approved (brand or palenque).
3. Brand-owner invites (lib/invite.ts): Spanish, "soy Victor de 3deMayo", opt-out link, postal address footer (INVITE_POSTAL_ADDRESS). Rules: needs email and brand, never to do_not_contact/declined/claimed/live, never to suppressed addresses, once per 30 days, 40 a day.
4. Newsletter (lib/newsletter.ts): to active subscribers not suppressed; footer with address and unsubscribe; one-click unsubscribe headers; delivery log per recipient, no double sends; 1000 per send.

## Data (migrations in db/migrations, all applied in production)
001 certification/claims base · 004 research_leads · 007 profile_mode (full/basic) · 009 verification levels (none, site, producer, certificate) · 010 brands + palenque_brand_links (lead, site, producer, certificate) · 011 brand_expressions (permissioned images) · 012 members · 013 login_tokens · 014 show_publicly · 015 brand_contacts · 016 brand_owners + brand_edit_requests · 017 brand_claim_requests + private brand contact fields · 018 email_suppressions + palenque_claim_requests · 019 member_favorites · 020 palenque_owners + palenque_edit_requests · 021 newsletter_sends + newsletter_deliveries.
Private tables (never in public routes, repo, or AI prompts): contacts, brand_contacts, brand_owners, *_claim_requests, *_edit_requests, members, subscribers, email_suppressions, newsletter_*.

## How things ship
- Every push to master is pulled and built on the server from CloudShell with an SSM command; changes that include a migration use their `scripts/rollout_*.sh`, plain changes use `scripts/rebuild.sh`. Each prints status codes (expect 200s and 401 for admin APIs signed out).
- Secrets are set only on the server with `scripts/set_secret.sh NAME` (allowlist in scripts/set_secret.py), never typed in chat.
- Local checks before each push: `npx tsc --noEmit`, scratch-database tests of the real routes, headless-browser hydration check.

## Rules that must not be broken
- Contact data stays in private tables. AI output is a lead until verified. No copying or hotlinking brand photos: permission is recorded or there is no image.
- Outreach identifies the sender, offers opt-out, and decliners become do_not_contact. We do not sell alcohol.
- Hydration: use `<style dangerouslySetInnerHTML>`; never give a `<Script>` an id that shadows a window global (the Clarity script id is `ms-clarity`); pages that fetch their own data and could cache an empty list need `force-dynamic`.

## Not built yet (see docs/ROADMAP.md)
Collective/association page (Mujeres del Mezcal), producer AI registration flow (/register for producers), visitors analytics view, English parity pass for newer pages, feature flags, Next.js 14.2.5 security upgrade, /documental content.
