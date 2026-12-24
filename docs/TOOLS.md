# Techcial tools list (what exists, where it lives, and whether it has a How-to)

Keep one row per tool. "How-to" = a step-by-step tab on the tool's own page. Status: none / draft / done.

| Tool | Address | Used for | Login | Brands | How-to |
|---|---|---|---|---|---|
| Upload portal | https://upload.techcial.com | Approved uploaders get a daily email link, then send video, image, audio or PDF files for 3deMayo, 24dejulio, NexaBuilder or Shared (with brand, label, asset type, palenque or slug, shot type, platform, notes). Admin: Master, Uploaders, Tokens, Media library (Raw, In edit, Review, Approved, Published). | Email link per day; admin needs master token | all | none (only inline notes) |
| Techcial Admin (Command Center) | https://techcial.com/orchestration/ | Dashboard, Workflow Launcher, Flow Composer, SEO Dashboard, Vendors, Platform Registry, Security, Backups, Settings | admin | all | none |
| 3deMayo admin | https://3demayo.com/admin | Registry, brands, claims, invites, members, newsletter (see docs/FEATURES.md) | magic link or password | 3deMayo | none |
| 3deMayo Invite email | /admin/brand-contacts → "Invite…" | Preview and send the brand-owner invite; opt-out and 30-day rules built in | admin | 3deMayo | none |
| 3deMayo Newsletter | /admin/send-newsletter | Write, preview, test and send to subscribers | admin | 3deMayo | none |
| 24dejulio admin | https://24dejulio.com/admin | CMS, editorial scoring, guides, newsletter, NOMs, SEO, users, visitors | admin | 24dejulio | none |
| NexaBuilder admin | https://nexabuilder.com/admin | Contractor leads, CRM, SEO, editorial, system health | admin | NexaBuilder | none |
| Techcial CDM API (content data management) | https://api.techcial.com (health: /health, info: /v1/info) | FastAPI service: submit, generate and check-duplicate content, internal link suggestions, brand profiles, metrics, content health. Repo valdezvictor/techcial-cdm (main.py). Anthropic key set; reads RDS (pg_trgm, cdm_submissions, seo_internal_links, 26 entities). | API only (no screen) | all | none |
| Social Command Center | (see Platform Registry) | Social posting | | all | none |

To fill in: addresses and logins for any tool not listed (Storyforge, Workflow Launcher, Flow Composer, Vendors). Add a row whenever a tool is built.

## Platform Registry entry for 3deMayo (paste into techcial.com Platform Registry)
- **Name:** 3deMayo
- **Domain:** 3demayo.com
- **Status:** live
- **Description:** Independent mezcal registry: palenques, maestras and brands, with owner claims, member accounts, invite email and newsletter.
- **Stack:** Next.js 14.2.5 (App Router, standalone), PM2, PostgreSQL on RDS (cv-prod-db / cafevivo_prod), Amazon SES, Gemini + Anthropic APIs for enrichment
- **EC2:** i-0bea4767802cff93b (us-west-1)
- **Priorities:** 1) Send first invite batch (Mon Dec 28) and watch Brand Claims. 2) Mujeres del Mezcal collective page after the Zoom. 3) Producer registration flow. 4) Visitors analytics. 5) Next.js security upgrade with snapshot.
- **Links:** Admin https://3demayo.com/admin · GitHub valdezvictor/3demayo · LLM Context docs/FEATURES.md

## Platform Registry entry for the CDM (from your Session 14 notes)
- **Name:** Techcial CDM
- **Domain:** api.techcial.com (HTTPS, SSL live)
- **Status:** live
- **Description:** Content Data Management API: content submit/generate/duplicate check, internal-link suggestions, brand profiles and metrics for all brands.
- **Stack:** FastAPI, PM2 (`cdm-api`), PostgreSQL on RDS (`cdm_submissions`, `pg_trgm`, `seo_internal_links`), Anthropic API
- **EC2:** i-06ce45c514e439d8c (the notes show the ID cut short; paste the full one)
- **Links:** GitHub valdezvictor/techcial-cdm
- **Note:** your Session 14 notes say 7 endpoints. `main.py` in the repo today has 13 routes (/health, /v1/info, /v1/content/submit, /v1/content/generate, /v1/content/{id}, /v1/content/check-duplicate, /v1/links/suggest, /v1/profiles/{brand_id}, /v1/metrics/{brand_id}, POST and DELETE /v1/links, PUT /v1/profiles/{id}, /v1/content-health/{brand_id}). Update the count when you paste it.
