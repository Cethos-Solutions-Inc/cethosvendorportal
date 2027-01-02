# Decisions

Architectural, product, and business decisions made in this project — with rationale, so future sessions don't relitigate settled questions.

## Format
Append new entries at the top (newest first). For each:

```
### 2027-01-02 — Every agreement is signed on the PDF, on one page (vendor 2027.1.1, recruitment 2027.1.2)
- **Decision (Raminder):** signing should work "like docusign". The portal, the NDA before an assessment and the clinician link open portal.cethos.com/nda/… instead of copying that page into this repo. It saves the signature and leads back.
- **How:** `action: "start"` makes a one-person link (`nda_signing_links.origin`): token hash only, 24 hours, no email, no reminder. NDA before GVSA, and no signing in "View as vendor", are checked at start.
- **The earlier form stays** on each page: the signing page needs supabase.co, which some countries block.
- **Order:** the admin repo's migration `20270102180000` and its edge functions go live first.
- **Live since 2 Jan 2027 04:50 UTC.** Signed live from the portal with a test vendor: NDA v3.0 (drawn) and GVSA v1.0 (typed). The application page and the clinician link are not tried live. 2027.1.2 removes the last mention of a code on the welcome page.

### 2027-01-01 — Clinician signing page scrolls to the confirmation (recruitment 2027.1.1)
- After signing, the page stayed at the bottom and the confirmation was out of view. The release 2027.1.0 is live since 2 Jan 2027 02:30 UTC.

### 2027-01-01 — Agreements: no code, signed PDF, locked record (admin 2027.1.0, vendor 2027.1.0, recruitment 2027.1.0)
- **Decision (Raminder):** "remove the code completely. If we are sending it to the email, it's a proof that the recipient signed", and prefill the PDF from the profile or application. The signer can correct the details; the profile is not changed.
- **How the signer is known:** portal = the sign-in (code sent to the vendor's email) and the signed PDF goes to that address; `verification_log` says how that session signed in. Everyone else = a personal link sent to their email. "View as vendor" sessions cannot sign.
- **Saving:** only through `record_agreement_signature()` (see `_lib/agreement-signing.ts`). The admin repo's migration `20270101230000` must be live first.
- **Kept for open pages:** routes `nda-otp-send` and `nda-otp-verify`. Remove them later.
- **Status:** active

### 2027-01-01 — Choosing email or phone sends the NDA code at once (vendor v2026.12.17)
- **Decision:** the channel buttons on the NDA and onboarding pages send the code themselves. Vendors without a usable phone still click "Send code" once; the page never sends a code only because it was opened.
- **Status:** active

### 2027-01-01 — Languages from the application form were missing on vendor profiles (vendor 2026.12.17, admin 2026.12.100)
- **Cause:** the form reads the `languages` table, the profiles use the two files below. Compared all codes: Cebuano, Cantonese, Ewe, Sorani and Badini Kurdish were missing in both files; Setswana and Spanish (Latin America) in the vendor file only.
- **Left out on purpose:** codes that repeat an entry under another code (`prs` = FA-AF, `zh-Hans` = ZH-CN, `zh-Hant` = ZH-TW, `tsn` = TN, `eng`, `emy`, `spa`, `zho`) and regional variants whose main language is in the list.

### 2026-12-31 — CSS gets plain colour fallbacks for old browsers (vendor v2026.12.16)
- **Decision:** `cssMinify: 'lightningcss'` with `cssTarget` from Chrome 99. Chrome 109 is the last version for Windows 7 and 8, so some vendors cannot update.
- **Not changed:** the recruitment app. It also uses Tailwind 4, but its buttons use hex theme colours and stay visible; only grey text and borders turn black.
- **Status:** active

### 2026-12-31 — Enter submits the code (vendor v2026.12.15)
- **Decision:** Enter does the same as the button on every code field. No automatic submit after the sixth digit, so a typing mistake does not use up an attempt.
- **Note:** `auth-otp-verify` records an attempt only when an unexpired code exists. A late code is refused with nothing recorded, so `attempts = 0` does not prove that the vendor never submitted.
- **Status:** active
### 2026-12-30 — A new language goes in three lists
- **Added (Raminder):** Twi `tw`, Ga `gaa`, Nankam `gur-nank`, Dholuo `luo`. Kasem `xsm` and Farefare `gur-GH` were in the `languages` table only.
- **Where:** the `languages` table (application form), `client/pages/admin/vendor-detail/data/languages.ts` in the admin repo, `apps/vendor/src/data/languages.ts` in the vendor repo. Same code, uppercase in the two files.
- **Note:** the native-language rule (admin repo) keeps Nankam and Farefare apart although both codes start with `gur`.

### 2026-12-23 — Phone numbers our SMS can't reach are saved as "not verified" (vendor v2026.12.9)
- **Context:** Twilio refuses our verification SMS to Bangladesh (error 21612), so those vendors could never save a phone. Raminder chose "Save it as not verified".
- **Decision:** on 21612 / 21408 only, `vendor-verify-phone` saves the number and copies it to `vendors.sms_unreachable_phone`. The phone is "not verified" while the two columns are equal, so any later edit of `vendors.phone` drops the marker by itself. APIs return this as `phone_unverified`. Codes for such vendors go by email only (login falls back to email, NDA phone channel refused).
- **Not covered:** numbers where Twilio accepts the message but the network drops it later; those still ask for a code.
- **Status:** active

### 2026-12-22 — Acholi added to the vendor profile language list (vendor v2026.12.8)
- **Note:** the application form reads the `languages` table, but the vendor profile and admin New vendor use static lists (`apps/vendor/src/data/languages.ts`, admin `client/pages/admin/vendor-detail/data/languages.ts`). A language added to the table must be added to both files too.
- **Status:** active

### 2026-12-22 — Country dropdowns list every country (recruitment v2026.12.1, vendor v2026.12.7)
- **Context:** an applicant in Uganda could not pick their country on join.cethos.com/apply.
- **Decision:** both apps carry the same full list. Names already stored stay as they were ("Turkey", "Czech Republic"), so existing records still match their dropdown option.
- **Status:** active
- **Affects:** `apps/recruitment/src/lib/constants.ts`, `apps/vendor/src/data/countries.ts` (keep in sync); admin repo add-vendor and customer country lists.

### 2026-12-22 — /sb file uploads were damaged by UTF-8 decoding (v2026.12.6)
- **Context:** Amruta (bug 5b31b0cd): downloaded vendor CVs do not open. Since the 16-17 Sep Vercel cutover `apps/vendor/api/sb.ts` turned multipart bodies into UTF-8 strings, replacing invalid bytes with U+FFFD, so stored PDFs grew ~1.8x and are unrecoverable.
- **Decision:** multipart bodies go to the handlers base64-encoded with `isBase64Encoded: true` (as Netlify did); text bodies stay strings. Affects `upload-cv` and `submit-invoice`. Any new file route through `/sb` relies on this.
- **Status:** active
- **Affects:** `apps/vendor/api/sb.ts`. Damaged CVs are restored from the recruitment application copy where one exists; other vendors re-upload.

### 2026-10-23 — Delivery bucket mapping + vendors.profile_photo_url (v2026.10.2)
- **Decision:** `step_deliveries.file_paths` entries resolve bucket as: explicit `bucket` field → that; `workflows/…` or `…/certified/…` → `quote-files`; else `vendor-deliveries` (checked against storage.objects on 2026-10-23, 0 mismatches). The old `step-deliveries` bucket in get-job-detail held nothing. Profile photos are now stored on `vendors.profile_photo_url` too (keyed by vendor id), because `cvp_translators` rows are missing for direct-onboarded vendors; get-profile reads COALESCE(cvp_translators, vendors).
- **Status:** active
- **Affects:** `apps/vendor/netlify/functions/_lib/storage.ts`, `get-job-detail.ts`, `get-profile.ts`, `supabase/functions/vendor-upload-photo`, `supabase/functions/cvp-request-test`, migration `20261023120000_vendors_profile_photo_url.sql`.

### 2026-10-19 — Clinician reviewer form asks for native language + locale (v2026.10.0)
- **Context:** Raminder (admin repo session): clinician profiles had no native language anywhere — the admin Find Vendors card showed none for clinicians and could not match on it. Decision: capture it explicitly at creation.
- **Decision:** `clinicianNativeLanguage` (languages.id, required) + `clinicianNativeLocale` (optional, variant id such as de-AT) on the clinician reviewer form. Values travel in `clinician_profile` jsonb as `nativeLanguage`/`nativeLocale`; the admin repo's `cvp-approve-application` writes ONE uppercase code (locale if set, else base) to `vendors.native_languages`. No new columns anywhere — the existing vendor field is what every matcher reads.
- **Status:** active
- **Affects:** `apps/recruitment/src/lib/schemas.ts`, `apps/recruitment/src/pages/Apply.tsx`, `apps/recruitment/src/lib/releaseNotes.ts`; admin repo edge fns `cvp-submit-application` / `cvp-approve-application`, admin `portalRegistry.ts` (recruitment 2026.10.0).

### 2026-10-06 — "Awaiting Cethos sign-off" confusion (Hammed Daud, vendor `fe91539b…`)
- **Context:** Ashish impersonated Hammed and saw both POs stuck at "Awaiting Cethos sign-off" with a rejected-invoice notice saying "Tick this purchase order" — but the box could not be ticked. `can_invoice` requires the PO's `vendor_payables` row to be `approved`. VPO-2026-00211's payable was `pending` at $1 (step rate $1/word × 1; his original invoice was $20); VPO-2026-00225 had **no payable at all** (PO issued 2026-07-30 before payables were wired), so staff had nothing to approve. 5 sent POs across 4 vendors had the same "no payable" gap; 9 more sit on `pending` payables.
- **Decision:** v2026.10.1 — the rejection notice only says "tick" when `can_invoice`; otherwise it says nothing to do until Ready to invoice; the badge reads "Awaiting Cethos sign-off — nothing for you to do yet". Data: created `pending` payables (mirroring PO rate/total) and linked them for the 5 payable-less POs (00225, 00266, 00209, 00208, 00224). Approval is staff's: admin order → Finance tab → Vendor payables → Approve (`manage-vendor-payables` `update_status`).
- **Status:** active

### 2026-10-06 — Duplicate invoice guard (v2026.10.0)
- **Context:** legacy per-step invoices (May–June 2026, `cvp_payments.step_id` set, no PO, no `cvp_invoice_lines`) were invisible to the lines-only "already invoiced" check in `vendor-get-purchase-orders` / `vendor-raise-invoice`, so the same step could be billed again against its PO (Abhinav Dang ×4, Marcus Olu Valdim, Osama Elalwany on 1 Oct, 16 live pairs in all).
- **Decision:** both functions now also look at live `cvp_payments` rows on the PO's `workflow_step_id`; the list marks them `already_invoiced`, the raise endpoint refuses with `STEP_ALREADY_INVOICED` (409). 13 legacy duplicates cancelled in prod (`voided_by = dedupe-2026-10-06`). Deployed via MCP, no-verify-jwt.
- **Status:** active

### YYYY-MM-DD — Short decision title
- **Decision:** what was chosen
- **Rationale:** why
- **Alternatives considered:** what was rejected and why
- **Status:** active | superseded by [date] | reverted
- **Affects:** which parts of the codebase or product this touches
```

If a decision is later reversed or refined, mark the old one **superseded** rather than deleting — the history matters.

## Decisions

### 2026-06-30 — Vendor "Guides" is a new `cvp_guides` system (embeds + files), NOT an extension of portal_documents
- **Decision:** Built a dedicated vendor-facing Guides section backed by a new `cvp_guides` table — embeddable how-to videos (Guidde / YouTube iframes) and/or uploaded docs, with title + category + optional description. New vendor page at `/guides` (sidebar item, icon `LibraryBig`); new admin manager at `/admin/guides` (QMS Hub tab). Edge fns: `vendor-list-guides` (this repo, vendor-session auth) + `cvp-manage-guides` (admin repo, staff_id-validated, mirrors `manage-portal-documents`). New private bucket `cvp-guides`. Migration `20260630_cvp_guides.sql`.
- **Rationale:** User wants guides to be "mostly embedded links (Guidde/YouTube), sometimes uploaded docs." The existing file-only `portal_documents` library (surfaced via `vendor-list-documents` as the Profile "Guides & Manuals" card) has no embed field and is a shared CETHOS-portal table with no `cvp_` prefix — extending it would violate the CLAUDE.md "new tables use cvp_, never touch non-cvp tables" rule and require admin-repo + migration changes to a shared table. A purpose-built `cvp_guides` is embed-native and cvp-compliant.
- **Supersedes:** the earlier-in-session decision to "reuse existing infra" (promote the file-only `GuidesSection` card to its own page) — that was made before the embed requirement surfaced. The old Profile card was removed; `/guides` is now the single Guides home. The 2 pre-existing vendor-audience `portal_documents` ("Vendor CV & Document Upload Guide", "Agency Linguist Roster: Build & Deliver Guide") are no longer surfaced to vendors; re-add as `cvp_guides` if still wanted.
- **`cvp-manage-guides` UX nicety:** accepts a pasted full `<iframe …src="…">` snippet (Guidde's share code) and normalizes to the bare `src` URL on write. Vendor page renders embeds in a sandboxed responsive `<iframe>`.
- **CSP gotcha (caught in live verification):** the vendor app's `Content-Security-Policy` in `apps/vendor/netlify.toml` had no `frame-src`, so it fell back to `default-src 'self'` and **blocked every third-party embed** (Guidde AND YouTube rendered as a broken frame, with no console error since the violation was header-level). Fix: added `frame-src 'self' https://embed.app.guidde.com https://*.guidde.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.loom.com`. **Any new embed host must be added to this allowlist** or its iframe silently breaks.
- **Status:** active. Backend (table + bucket + both fns) live on prod and verified end-to-end via curl; frontends on worktree branches `feat/vendor-guides-section` (this repo) + `feat/admin-guides` (admin repo) pending branch-deploy + Chrome-MCP verification, then merge.
- **Affects:** `supabase/migrations/20260630_cvp_guides.sql`, `supabase/functions/vendor-list-guides/`, `apps/vendor/src/components/guides/GuidesPage.tsx`, `apps/vendor/src/api/vendorGuides.ts`, vendor App.tsx + VendorSidebar; admin repo `cvp-manage-guides`, `client/pages/admin/AdminGuides.tsx`, admin App.tsx + QmsHubLayout.

### 2026-06-30 — Vendor side of the CAPA/NC escalation loop (pairs with admin PR #1291)
- **Decision:** Built the vendor-facing surface for the vendor CAPA/NC escalation loop. Backend RPCs already existed on prod (admin branch `feat/vendor-capa-escalation`, migration `20260630_qms_vendor_capa_escalations.sql`, not back-filled into either repo). Vendor identity is `public.vendors(id)` resolved from `vendor_sessions.session_token` — vendors have NO `auth.users` identity, so authorship is recorded as `vendors.id`.
- **What shipped (vendor repo):** edge fns `vendor-get-capa-actions` (→ `qms_list_vendor_escalations`), `vendor-capa-respond` (acknowledge → `qms_vendor_ack_escalation`; submit + optional evidence upload to private `vendor-capa-evidence` bucket, 10 MB → `qms_vendor_submit_escalation`), `notify-vendor-capa-reminder` (cron-secret gated, reads `qms_vendor_escalation_reminders`, emails vendors via Brevo). Migration `20260630_qms_vendor_escalation_reminder_cron.sql` schedules `qms-vendor-escalation-reminder-daily` (14:30 UTC, vault `cron_shared_secret`). Frontend: `api/vendorCapaActions.ts`, `components/quality-actions/QualityActionsList.tsx` (mirrors PurchaseOrderList), `/quality-actions` route + sidebar entry, dashboard banner. Version → `2026.6.3`.
- **Key facts about the RPCs (from the admin migration, verified against `supabase/tests/vendor_capa_escalation.mjs`):** all are `public.` SECURITY DEFINER returning `jsonb`, granted anon/authenticated/service_role; call them with supabase-js `.rpc(name, {p_*})`. `qms_list_vendor_escalations(p_vendor_id)` returns a jsonb ARRAY (not a rowset) of open escalations (status awaiting_ack/acknowledged/returned only — a submitted response moves to `response_submitted` and drops off the vendor list). `qms_vendor_submit_escalation` takes a `p_evidence_path` string — the edge fn uploads the file FIRST then passes the path. RPCs raise exceptions ("Not authorised.", "Root cause is required.", …) → surfaced to the UI.
- **Status:** code complete, `tsc`/build green. **Deferred (needs the user's Supabase creds):** deploy the 3 fns `--no-verify-jwt` (MCP/Dashboard deploy flips verify_jwt→true; see 2026-05-14), `supabase db push` the cron migration, dev-branch seed test (bootstrap a minimal schema slice — full replay dies on missing shared `languages` table), live-verify on vendor.cethos.com, and bump the `vendor` entry in the ADMIN repo `client/lib/portalRegistry.ts` at release.
- **Affects:** `supabase/functions/vendor-get-capa-actions|vendor-capa-respond|notify-vendor-capa-reminder`, `supabase/migrations/20260630_qms_vendor_escalation_reminder_cron.sql`, `apps/vendor/src/{api/vendorCapaActions.ts, components/quality-actions/QualityActionsList.tsx, components/layout/VendorSidebar.tsx, components/dashboard/VendorDashboard.tsx, App.tsx, lib/releaseNotes.ts}`.

### 2026-06-26 — Vendor Trainings page must call FUNCTIONS_BASE directly, NOT the /sb proxy
- **Decision:** `apps/vendor/src/api/vendorTrainings.ts` now calls `${FUNCTIONS_BASE}/vendor-get-trainings` (+ `-training-detail`, `-mark-training-complete`) directly, like every other vendor data module. Removed its bespoke `/sb` override.
- **Rationale:** The `/sb/*` proxy only maps the handful of endpoints reimplemented as Netlify lambdas (auth, jobs, profile, CV…). The training endpoints have NO lambda + no redirect in `apps/vendor/netlify.toml`, so `/sb/vendor-get-trainings` fell through to the SPA catch-all and returned HTML → the Trainings page died with "Unexpected token '<'… is not valid JSON" for ALL vendors in prod. Caught via admin "View as vendor" impersonation. The Supabase edge fns exist & work (verified through api.cethos.com with CORS `*` + a live impersonation session token → HTTP 200, correct trainings incl. `required:true`).
- **Alternatives considered:** (a) add Netlify lambdas + `/sb` redirects for the 3 endpoints — rejected as needless reimplementation; trainings isn't in the geo-block-critical set, and peers (guides/roster/quiz/iso-evidence) already hit FUNCTIONS_BASE directly. (b) toml redirect-proxy `/sb/*`→Supabase URL — rejected (can't inject the apikey/headers cleanly, inconsistent with peers).
- **Status:** active
- **Affects:** vendor portal Trainings list + detail + mark-complete. Pairs with the admin-side assignment email (`vendor-send-training-assignment`).

### 2026-06-19 — Agency roster Phase 1 (A3 + start of A5/A6/A7) — blinded roster, deterministic gate
- **Decision:** Built the deferred blinded agency roster. Agencies maintain `public.vendor_roster_linguists` (+ child tables for language pairs, domains→`qms.subject_matters`, roles→`qms.role_types`) under their account. Each linguist has an opaque `handle`, optional private `real_name`, a blinded `cv_path` (private bucket `vendor-roster-cvs`), `competence_basis_code` (→`qms.competence_bases`), and a per-linguist `iso_attested` checkbox.
- **Eligibility is DETERMINISTIC (no AI):** `public.roster_linguist_is_eligible()` = active + iso_attested + CV uploaded + competence basis + ≥1 pair + ≥1 role + ≥1 domain. Chosen over AI CV vetting because a reproducible checklist + agency attestation is far more ISO-audit-defensible than a black-box score (and faster to ship). `cvp-vet-roster-cv` deferred, advisory-only when added.
- **Blinded contract is DB-enforced:** RLS denies `authenticated`/staff any SELECT on `vendor_roster_linguists` (and the evidence release table); staff read only via the definer view `public.vendor_roster_linguists_safe` (handle, competence label, flags, is_eligible — NO real_name/cv_path). Non-sensitive child tables (pairs/domains/roles) are staff-readable for job matching. service_role (edge fns) bypasses.
- **Evidence is on-demand, NOT pre-uploaded** (user clarified: agencies upload a blinded CV + *attest* they hold evidence). Tables `roster_evidence_demands` + `roster_evidence_releases` (+ bucket `roster-evidence-locker`) built for the Day-2 demand→release→locker flow.
- **qms.* is NOT exposed to PostgREST** → reference data (competence bases/roles/subject matters/languages) served via new `public.roster_reference_data()` SECURITY DEFINER RPC. Edge fns must NOT use `.schema("qms")`.
- **Delivery picker (A5):** `step_deliveries.roster_linguist_id` FK added + WORM trigger `trg_sd_roster_worm` (locks the linguist once `review_status='approved'`). DeliverModal dropdown wiring is Day-2.
- **T&C (A7):** `agreement_type` CHECK extended with `roster_terms`; `vendors.roster_terms_signed_at`/`_template_id` mirror cols added. Template row + gate is Day-2.
- **Shipped this PR (vendor):** migration `20260619_agency_roster_phase1.sql`, edge fns `vendor-roster-list/-upsert/-delete/-upload-cv` (deployed `--no-verify-jwt`), `_shared/roster-shared.ts`, vendor Roster tab (`components/roster/RosterManager.tsx`, `api/vendorRoster.ts`, route + agency-gated sidebar item). Admin viewer + delivery picker + demand flow are Day-2.
- **Status:** Phase 1 in progress. Migration + RPC applied to prod; functions deployed; vendor build green. Admin repo branch `feat/agency-roster` pending Day-2.
- **Affects:** see files above; admin repo Day-2: `admin-roster-read`, `VendorRosterTab`, `WorkflowPipeline` handle pill, evidence-demand fns.

### 2026-06-09 — Agency-onboarding PR A2 shipped + 3 e2e-caught bugs fixed
- **PR #230 (vendor repo):** `cvp-approve-application` now branches on `applicant_type='agency'` / `role_type='agency'`. Provisions a `vendors` row with `vendor_type='agency'`, `contractor_type='business'`, `business_name`, `tax_id`, 7 new `agency_*` mirror columns. Sets `roster_required=true` so the agency can't be assigned jobs until PR A5's per-job linguist picker resolves a qualified linguist. Skips cvp_translators / cvp_translator_domains / vendor_language_pairs / vendor_rates seeding entirely. Migration `20260609_agency_vendor_mirror_columns_and_roster_gate.sql` adds the columns + backfills `roster_required=true` for the 2 existing agency-shaped vendors.
- **PR #928 (admin repo):** The approval modal previously opened at the per-domain selection step and 'Continue to notes' was permanently disabled when there were no test combinations. Agency apps therefore couldn't be approved through the UI. The modal now jumps straight to the notes step for agency apps with a green callout that explains roster_required. Caught during live e2e.
- **PR #231 (vendor repo hotfix):** `cvp-approve-application` had a guard `if (approveIds.length === 0) return 400 no_combinations_to_approve` that fired BEFORE the agency branch ran. Hoisted `isAgencyApp` earlier and skipped the guard for agency. Caught during live e2e on the second click attempt (UI was fixed in #928 but the function still rejected).
- **E2E verification (Chrome MCP + DB):** Submitted a fresh agency app via API → opened admin recruitment-detail for it → clicked Approve → modal jumped to notes step with agency callout → filled notes → Preview email (AI rewrite succeeded) → Approve & send welcome → modal closed. DB confirms: app.status='approved', vendor row created with vendor_type='agency', contractor_type='business', business_name + tax_id populated, all 4 services in agency_services_offered, every agency_* mirror column populated, roster_required=true, cvp_translator_id=NULL, vendor_auth row created (password setup token), and translator_rows_with_email=0 (no cvp_translators row, as designed).
- **Status:** active. PRs #230 + #928 + #231 all merged 2026-06-09.

### 2026-06-09 — Agency services now include Cognitive Debriefing (PR #228)
- **Decision:** Add `cognitive_debriefing` as a 4th selectable service on `/apply/agency`. Supersedes the earlier scoping decision ("CD stays individual-only because the form vets a named credentialed person") — that constraint was correct for the individual-applicant path but not for agencies, since the blinded-roster + per-job linguist picker model (PRs A3-A5) handles per-linguist clinician credentials post-approval.
- **Why:** LSPs and CROs commonly offer CD alongside translation/interpretation, sub-contracted to in-house clinicians or vetted external clinicians on their roster. The form change is small (one chip in the Services Offered grid + a conditional CD Profile sub-section); the heavy lifting for clinician credential vetting moves to the roster build in PR A3.
- **Agency-level CD declaration captures:** COA/PRO instrument types + therapy areas (both required when CD is picked). Language Pairs trigger also includes CD (study source → patient interview target).
- **Out of scope for this PR:** per-linguist license / GCP / EMA familiarity / instrument depth — those go on the blinded roster (PR A3+).
- **No DB migration needed:** `agency_services_offered` is text[] with no value CHECK; the existing `cog_instrument_types` + `cog_therapy_areas` columns receive the agency-level capability arrays.
- **Verification:** Live verified on join.cethos.com — all 4 service options render; picking CD reveals "Cognitive Debriefing Profile" with required Instrument Types + Therapy Areas fields, plus Language Pairs; other service profile sub-sections stay hidden.
- **Status:** active. Supersedes the "translator/interpreter/transcriber only" scope captured in the 2026-06-09 Agency-onboarding planning entry.

### 2026-06-09 — Agency-onboarding PR A1 → A1b (dedicated /apply/agency route, multi-service form) shipped
- **Decision evolution:** Original PR A1 (#226) added an "Individual / Agency" toggle inline on the translator/interpreter/transcriber forms. User feedback caught the problem mid-stream: real LSPs offer multiple services in one application, and forcing them to pick a single role at apply time was wrong. PR A1b (#227) refactors agencies onto a dedicated `/apply/agency` route with a multi-service form (Translation / Interpretation / Transcription as checkboxes). Per-service sub-sections render conditionally based on the picks.
- **Schema model:** Agency rows now use `role_type='agency'` + new `agency_services_offered text[]`. Migration `20260609_agency_services_offered_role_type.sql` widens the role_type CHECK and adds a cross-check constraint enforcing `applicant_type='agency' ⟺ role_type='agency'`. Per-service extras (domains for translation, modes+settings for interpretation, languages+specializations for transcription) reuse existing columns.
- **Schema simplification:** Three per-role agency schemas (translatorAgencySchema/interpreterAgencySchema/transcriberAgencySchema) collapsed to ONE `agencyApplicationSchema` with `superRefine` cross-field validation (e.g. languagePairs required when translation OR interpretation picked; domains required when translation picked; etc.).
- **Routing:** `/apply` restored to individual-only (5-role selector) with a banner at the top linking to `/apply/agency`. `/apply/agency` is a new dedicated page (`ApplyAgency.tsx`) wrapping `<AgencyForm />`.
- **Verification:** Live verified on join.cethos.com via Chrome MCP — `/apply/agency` loads with title "Apply as an Agency"; default state hides per-service sub-sections; checking Translation reveals Language Pairs + Translation Profile while keeping Interpretation/Transcription hidden. `/apply` shows the banner link "Apply as an Agency →" and the inline toggle is gone.
- **Why split rather than keep the toggle:** Agencies typically offer 2-3 services. The toggle inside the per-role form forced staff to file multiple applications or pick the "primary" role arbitrarily. The dedicated route makes the multi-service nature explicit and lets downstream provisioning create ONE vendor with multi-role eligibility (lined up for PR A2).
- **Status:** active. PR A1 (#226) and A1b (#227) both merged 2026-06-09. Future deferred PRs A2-A7 (approval flow, roster, AI CV vetting, QMS-at-roster-grain, per-job picker, admin viewer, WORM/notifications) still pending.
- **Affects:** [apps/recruitment/src/App.tsx](apps/recruitment/src/App.tsx), [apps/recruitment/src/pages/ApplyAgency.tsx](apps/recruitment/src/pages/ApplyAgency.tsx), [apps/recruitment/src/components/AgencyForm.tsx](apps/recruitment/src/components/AgencyForm.tsx), [apps/recruitment/src/lib/schemas.ts](apps/recruitment/src/lib/schemas.ts), [supabase/functions/cvp-submit-application/index.ts](supabase/functions/cvp-submit-application/index.ts), [supabase/migrations/20260609_agency_application_columns.sql](supabase/migrations/20260609_agency_application_columns.sql), [supabase/migrations/20260609_agency_services_offered_role_type.sql](supabase/migrations/20260609_agency_services_offered_role_type.sql).

### 2026-06-09 — CD application form: PR 2 (EMA / concept elicitation / special pops / GCP / license / time zone) shipped
- **Decision:** PR 2 of the CD form expansion (vendor PR [#225](https://github.com/ssraminder/cethosvendorportal/pull/225)) adds the deferred "worth considering" fields from the original verdict. Migration `20260609_cd_application_ema_gcp_license_tz.sql` adds 10 columns: `cog_ema_familiarity`, `cog_concept_elicitation_years`, `cog_special_populations text[]`, `cog_gcp_trained` + `cog_gcp_year`, `cog_license_{type,jurisdiction,number,active}`, `cog_timezone`. Two new form sections ("Regulatory & Specialized Experience", "Professional License (optional)") added to the CD form on join.cethos.com. Time zone slotted into Availability & Rate.
- **Verification:** Local build clean. Edge function v67 deployed CLI `--no-verify-jwt`. **Live verification on join.cethos.com** via Chrome MCP — all 6 new field labels render (EMA, Concept-elicitation, Special populations, GCP, License type, Time zone), plus both new sections.
- **Status:** active.
- **Affects:** [apps/recruitment/src/lib/constants.ts](apps/recruitment/src/lib/constants.ts), [apps/recruitment/src/lib/schemas.ts](apps/recruitment/src/lib/schemas.ts), [apps/recruitment/src/pages/Apply.tsx](apps/recruitment/src/pages/Apply.tsx), [supabase/functions/cvp-submit-application/index.ts](supabase/functions/cvp-submit-application/index.ts), [supabase/migrations/20260609_cd_application_ema_gcp_license_tz.sql](supabase/migrations/20260609_cd_application_ema_gcp_license_tz.sql).

### 2026-06-09 — CD application form: PR 3 admin viewer shipped (admin repo PR #924)
- **Decision:** Admin recruitment-applicant detail page in `cethos_app_figma_design_v1` now renders all new CD fields (PR 1 + PR 2). Existing "Professional Background" section extended with Pharma/CRO Clients (captured but never shown), Sample Report on File, Availability, Time Zone. Three new conditional sections render only when their fields are populated: "Patient Interview Experience", "Regulatory & Specialized Experience", "Professional License". Expected Rate label dynamically shows the chosen currency instead of hardcoded "(CAD)".
- **Conditional rendering choice:** Historical apps (Amir / Narges / Mohammadkazem, Apr 23–25 — all submitted before the new fields existed) won't show empty section frames. Confirmed via live verification of Amir's page on portal.cethos.com — new sections correctly absent because his rows have null in all new columns.
- **Status:** active.
- **Affects:** [client/pages/admin/RecruitmentDetail.tsx](client/pages/admin/RecruitmentDetail.tsx) (admin repo).

### 2026-06-09 — Agency vendor onboarding + blinded roster + per-job linguist picker (PLANNED, decisions captured)
- **Decision:** Sequenced 7-PR build (A1–A7) for agency-applicant flow on join.cethos.com + blinded-roster vendor portal + per-job linguist picker. To be developed right after the CD form expansion. Eligible roles: translator, interpreter, transcriber. NOT clinician_reviewer or cognitive_debriefing (those vet a specific named person).
- **Open decisions answered (2026-06-09):**
  1. **Existing agency-shaped vendors require migration** — bulk-convert vendors where `vendors.business_name` is populated to `vendor_type='agency'`, mark roster-required, prompt at next portal login. Don't grandfather.
  2. **Roster strictly private to the agency** — display name is even optional for the agency itself; RLS denies all staff/admin SELECT on roster CV path + display name. Cethos sees only roster UUID + AI completeness flag. Product copy must say "Your roster is private. Cethos sees only the AI completeness flag + a roster UUID."
  3. **Per-job picker always required** for agency deliveries (every role, every job), not just regulated work.
  4. **CV redaction is the agency's responsibility** — Cethos does not run a PII redactor. But Cethos DOES run an **AI completeness vetting pass** on every uploaded CV (new edge function `cvp-vet-roster-cv` using Anthropic doc input). Required CV completeness fields: education, years experience, language pairs claimed, **specializations (explicit ask per user)**, role-relevant credentials. AI returns `{ has_*, completeness_score, missing_fields[] }`. Agency sees the detail; staff sees only the boolean pass/fail. **A roster linguist is not selectable on a job until CV passes vetting.** CV upload is required for every roster row.
  5. **Cross-agency roster reuse is out of scope** — each agency's roster is fully siloed.
  6. **Application-time language-pair capture is required** — agencies declare approximate pair list at apply time for early routing; roster remains source of truth post-approval.
  7. **Per-job linguist pick: editable until step approval, then WORM** — pick at accept, freely changeable until Cethos approves the step (status='approved'), then locked forever for audit. Every swap writes a `notification_log` row with `event_type='roster_swap'` (prior + new linguist + reason). Picker eligibility filter live (language pair + service + QMS qualification). Swap to ineligible returns 409 like the §6.2 separation check.
- **Privacy contract is the load-bearing piece** — RLS on `vendor_roster_linguists` must deny staff SELECT on `display_name` and `redacted_cv_path` columns (only agency-owner role + service_role read). Any admin viewer that surfaces roster info shows only UUID + pass/fail flag + role + language pairs + QMS qualification state. The promise to agencies is product-level, but the DB-level RLS is what makes it real.
- **PR sequence:**
  - A1: Application toggle + agency-specific columns + UI + edge fn variant
  - A2: Approval flow + existing-agency bulk migration
  - A3: Roster table schema + vendor portal CRUD + RLS + `cvp-vet-roster-cv` AI edge function
  - A4: QMS qualification at roster grain (`qms.role_qualifications.vendor_roster_linguist_id`)
  - A5: Per-job picker on accept + swap audit + WORM on approval
  - A6: Admin viewer (roster tab on agency vendor profile; UUID + flags only, no CV access)
  - A7: WORM trigger extension + notify-step-lifecycle includes roster context for agency steps
- **Status:** planned with all open decisions answered. Ready to start PR A1.
- **Affects:** future work on `apps/recruitment/src/pages/Apply.tsx`, `cvp-submit-application`, `cvp-approve-application`, new `vendor_roster_linguists` table + RLS, new `cvp-vet-roster-cv` edge function, vendor portal Roster tab + DeliverModal picker, admin RecruitmentDetail + AdminVendorDetail, `qms.role_qualifications` schema change, WORM trigger extension.

### 2026-06-09 — CD application form: restore CV upload + add rate / interview specifics / eCOA platforms (PR #224)
- **Decision:** Expand the Cognitive Debriefing applicant form on join.cethos.com to capture rate, interview volume + modes, direct-patient-interview confirmation, remote eCOA platforms, and a (mandatory) CV. Reuse the existing `cv_storage_path`, `cog_rate_expectation`, `cog_rate_currency`, and `cog_sample_report_path` columns that already existed on `cvp_applications` but were ignored by the schema/form/edge function.
- **Regression caught in review:** `<CvSection>` was rendered in the translator/interpreter/transcriber/clinician forms but had been dropped from the CD form block — while the submit handler `onCogSubmit` still gated submit on `cvFile`. So the CD path had been silently unsubmittable from the UI. The 3 historical CD apps in prod (Amir/Narges/Mohammadkazem, all Apr 23–25) were submitted before the regression. CvSection restored inline.
- **New columns (migration `20260609_cd_application_interview_fields.sql`):** `cog_interviews_conducted varchar` (bracketed 0 / 1-10 / 11-50 / 51-200 / 200+), `cog_conducts_direct_patient_interviews boolean`, `cog_interview_modes text[]`, `cog_ecoa_platforms text[]`, plus a follow-up `cog_additional_languages uuid[]` because the form was already sending `cogAdditionalLanguages` but the edge function had no column to receive it.
- **Rationale:** Rate is required to match a consultant to a project budget at all. # of interviews and direct-patient confirmation distinguish actual debriefers from desk-only LV staff (years of experience didn't separate these). Interview modes + eCOA platforms gate remote work, which is now most CD demand. CV was missing from the form despite being required server-side.
- **Alternatives considered:** (a) Storing `cog_interviews_conducted` as int instead of bracketed varchar — rejected to match how `cog_years_experience` is captured (bracket selects throughout the form, store the lower bound or label). (b) Free-text eCOA platforms — rejected; fixed multiselect lets staff filter on it.
- **Verification:** Local Vite build clean. `cvp-submit-application` v66 redeployed via CLI `--no-verify-jwt`. **Live verification on join.cethos.com** (Chrome MCP, post-Netlify deploy): `/apply?role=cognitive_debriefing` renders Personal Information → Professional Background → Languages → Experience Profile → **Patient Interview Experience** (new section with CD-interviews-conducted dropdown, interview-modes multiselect, eCOA-platforms multiselect, direct-patient-interview checkbox) → **Availability & Rate** (now actually has Hourly rate + Currency) → **Resume / CV** (restored) → Additional Information → Consent. All 5 new fields confirmed by JS-tree scrape.
- **Deferred to PR 2 / PR 3:** EMA familiarity, concept elicitation years, special populations, GCP training + year, professional license details, time zone; admin viewer in cethos_app_figma_design_v1 updates; V1 confirmation email acknowledging CV.
- **Status:** active.
- **Affects:** [apps/recruitment/src/lib/constants.ts](apps/recruitment/src/lib/constants.ts), [apps/recruitment/src/lib/schemas.ts](apps/recruitment/src/lib/schemas.ts), [apps/recruitment/src/pages/Apply.tsx](apps/recruitment/src/pages/Apply.tsx), [supabase/functions/cvp-submit-application/index.ts](supabase/functions/cvp-submit-application/index.ts), [supabase/migrations/20260609_cd_application_interview_fields.sql](supabase/migrations/20260609_cd_application_interview_fields.sql). PR [#224](https://github.com/ssraminder/cethosvendorportal/pull/224).

### 2026-05-19 — `requireStaff()` invalid_token incident: pass JWT to `auth.getUser(token)`, use service_role as apikey

- **Symptom:** Admin portal returned 401 on every staff-only edge function (`cvp-get-cv-url`, `cvp-approve-application`, …). Response body was `{"success":false,"error":"invalid_token"}`. The user's JWT was valid (decodable, unexpired) and `GET /auth/v1/user` with that bearer returned 200 OK — yet the function's internal `requireStaff()` rejected it.
- **Root cause (two stacked bugs in [supabase/functions/_shared/require-staff.ts](supabase/functions/_shared/require-staff.ts)):**
  1. `auth.getUser()` was called **without** the token argument. supabase-js v2 then falls back to the client's stored session, but the client was constructed with `persistSession: false`. With no session, the auth library sent no Authorization header to `/auth/v1/user`, which returned `invalid_token`. The `global.headers.Authorization` config only applies to db/storage/functions calls, *not* the auth client.
  2. The validator client was constructed with `SUPABASE_ANON_KEY` as its apikey. Per the 2026-05-14 key-format rollout, the anon key is now ambiguous (legacy JWT vs new `sb_publishable_*`). A mismatched apikey makes `/auth/v1/user` return `Invalid API key`. service_role is universally accepted.
- **Fix (PR #184):** pass the JWT explicitly (`auth.getUser(token)`) **and** use `service_role` as the apikey for the validator client. Redeploy every function that imports `requireStaff`: `cvp-get-cv-url`, `cvp-approve-application`, `cvp-approve-prescreen-outcome`, `cvp-reject-application`, `cvp-request-info`, `cvp-request-references`, `cvp-staff-reply`, `cvp-preview-quiz`.
- **Diagnostic note:** The bug was finally pinned via **Chrome MCP** — the Claude-in-Chrome extension let us read the live admin tab's localStorage session and run direct fetches against the function with the actual bearer. Three back-to-back fetches told the whole story: `/auth/v1/user` 200, function 401, function with no apikey still 401 — confirming the failure was inside the function's call to `getUser()`, not at the gateway, not in the client. Future debugging tip: if a function says invalid_token but the JWT is decodable and `/auth/v1/user` accepts it, check **how** the function is validating (token-arg present? apikey correct?).
- **Status:** active. All 8 functions redeployed via `supabase functions deploy --no-verify-jwt --project-ref lmzoyezvsjgsxveoakdr`. Confirmed via Chrome MCP probe with bogus applicationId: every function returns 404/400 (post-auth content validation) instead of 401.
- **Affects:** every existing and future edge function calling `requireStaff`. Single point of validation, so the fix is permanent.

### 2026-05-19 — TM-Cethos → vendor-portal callback is the durable break point for test-submission state

- **Incident:** Of 29 TM-Cethos test jobs marked `jobs.status='submitted'` between Apr 30 and May 18, **only 5** were properly reconciled to the vendor-portal side. 24 vendor-portal rows were stuck in `expired`/`sent`/`viewed` despite TM having the submission. The hourly `cvp-check-test-followups` cron kept sending V4 reminders for the still-pending VP rows, so applicants who had genuinely submitted received "your test expires in Xh" reminders — many complained "I submitted, why are you emailing me again?"
- **Root cause:** `cvp-record-tm-submission` (shipped 2026-05-01, shared-secret authed with `TM_INBOUND_KEY`) is the endpoint TM-Cethos is supposed to call when a translator clicks Submit in the TM editor. **TM-Cethos doesn't reliably call it.** The endpoint receives zero hits in normal operation. Edge-function logs across the last 24h of incident show no `cvp-record-tm-submission` invocations even while TM submissions were happening. The May 1 backfill script (`scripts/backfill-tm-submissions.ts`) only patched 4 hardcoded jobs and was never re-run.
- **Decision (defensive layer in vendor-portal):** [supabase/functions/cvp-check-test-followups/index.ts](supabase/functions/cvp-check-test-followups/index.ts) now calls `expireIfSiblingDone(submissionId, combinationId)` before each V4 reminder / V5 expiry. If any sibling submission on the same `combination_id` is already in `submitted`/`assessed`/`approved`/`rejected`, the stale row is auto-expired and no email goes out. This catches the most common pattern (duplicate stale row from a re-send) but does NOT catch the case where the ONLY row is stuck. The full fix requires TM-Cethos to actually call `cvp-record-tm-submission`.
- **Decision (one-shot reconciler):** [supabase/functions/cvp-reconcile-tm-stuck/index.ts](supabase/functions/cvp-reconcile-tm-stuck/index.ts) accepts `{items:[{submissionId, submittedContent, submittedAt}]}` and idempotently flips VP rows, updates combination/application, and triggers `cvp-assess-test`. Use it as a manual stop-gap when the TM callback fails. To rebuild the items array, query the TM-Cethos project's `jobs` + `segments` tables (cross-project via Supabase MCP works) — `external_ref LIKE 'test_submission:<vp_submission_uuid>'` is the linkage.
- **What's NOT addressed:** the TM-Cethos side fix itself (different repo), and the unidentified source of the 2026-05-15 mass V3 re-send. Combos involved were `test_sent`, not `pending`, so `cvp-send-tests` shouldn't have touched them — yet 27 V3s went out in a 5-minute window between 20:07 and 21:12 UTC on May 15.
- **Status:** active. Reconciler deployed; defensive sibling check shipped; cron re-enabled with the new behavior.
- **Affects:** `supabase/functions/cvp-check-test-followups/index.ts`, `supabase/functions/cvp-reconcile-tm-stuck/index.ts` (new), `supabase/functions/cvp-record-tm-submission/index.ts` (still the right endpoint, just needs the caller wired), `scripts/backfill-tm-submissions.ts` (stale; needs generalization or deletion).

### 2026-05-15 — Pre-deploy audit script + verify_jwt regression incident
- **Incident:** Vendor reported "load failed (api.cethos.com)" on document upload. Root cause: 7 vendor-facing edge functions had silently regressed to `verify_jwt=true` after being redeployed via MCP or the Supabase Dashboard without the `--no-verify-jwt` flag. The Supabase gateway rejected vendor session UUIDs at the edge with `UNAUTHORIZED_NO_AUTH_HEADER` / `UNAUTHORIZED_INVALID_JWT_FORMAT` *before* the function code ran, so the internal `vendor_sessions` validation never executed. Affected: `vendor-upload-certification`, `vendor-iso-evidence-complete-item`, `vendor-iso-evidence-explain-item`, `vendor-iso-quiz-get`, `vendor-iso-quiz-submit`, `vendor-submit-bug-report`, `vendor-submit-reference-feedback`. All redeployed with `--no-verify-jwt`.
- **Decision:** Land `supabase/scripts/audit-verify-jwt.sh` — probes every vendor-facing function with `POST {}` (no auth) and asserts the response body does NOT contain `UNAUTHORIZED_NO_AUTH_HEADER` / `UNAUTHORIZED_INVALID_JWT*`. Exits non-zero if any function regresses. Run before merging anything that touches edge-function deploys, and as a sanity check whenever the user reports an upload/auth break.
- **MCP deploy gotcha:** `mcp__supabase__deploy_edge_function` defaults `verify_jwt` to `true` when the parameter is omitted. The Supabase CLI `--no-verify-jwt` flag is the safe path. When using the MCP, **always** pass `verify_jwt: false` for vendor-portal-facing functions (anything called by `apps/vendor/src/api/`, anything under the `/sb/*` Netlify redirect, anything the recruitment app calls publicly).
- **Status:** active. Audit script at `supabase/scripts/audit-verify-jwt.sh` — 13 functions in the protected list, all green as of 2026-05-15.
- **Affects:** `supabase/scripts/audit-verify-jwt.sh` (new). No code changes; this is a guardrail.

### 2026-05-14 — Edge functions called from the browser must have `verify_jwt: false`

- **Decision:** Any Supabase Edge Function called from the vendor portal browser bundle (or any other Vite app that uses the new-format `sb_publishable_*` anon key) **must** be deployed with `verify_jwt: false`. Authentication is the function's own responsibility — typically a `vendor_sessions.session_token` lookup or equivalent.
- **Rationale:** Netlify's `VITE_SUPABASE_ANON_KEY` is now the new-format publishable key (`sb_publishable_1m5yceJyp7UB8KLHN3KtEg_D5ks4rOq`), which is **not** JWT-shaped. With `verify_jwt: true`, the Supabase gateway tries to parse the Bearer token as a JWT, fails with `sb-error-code: UNAUTHORIZED_INVALID_JWT_FORMAT`, and returns `401 {"code":"UNAUTHORIZED_INVALID_JWT_FORMAT","message":"Invalid JWT"}` before the function code ever runs. This was the root cause of the long-running `cvp-get-my-domains` 401 across PRs #140, #155, #156 — those PRs added dual-auth + better error reporting + auto-logout, all working as designed, but none of them fixed the gateway-level rejection because the legacy JWT anon key (still listed in the project as the "legacy" key) only worked from curl tests where we used it manually.
- **MCP redeploy hazard:** The `mcp__supabase__deploy_edge_function` tool defaults `verify_jwt` to `true`. Every redeploy of a function via MCP without explicit `verify_jwt: false` re-introduces the bug. Always pass `verify_jwt: false` explicitly when deploying a browser-callable function.
- **What's safe to keep at `verify_jwt: true`:** server-to-server callers (cron via `pg_cron`/Supabase scheduled functions, other edge functions, external services with their own JWT) that pass the legacy JWT anon key or the service role JWT.
- **Status:** active.
- **Affects:** [supabase/functions/cvp-get-my-domains/index.ts](supabase/functions/cvp-get-my-domains/index.ts) (fixed v26). **Known still-at-risk:** other browser-callable functions with `verify_jwt: true`, including `vendor-iso-evidence-complete-item`, `vendor-iso-evidence-explain-item`, `vendor-iso-quiz-get`, `vendor-iso-quiz-submit`, `vendor-iso17100-assess`, `vendor-submit-bug-report`, `vendor-submit-reference-feedback`, `vendor-upload-certification`, `secure-upload-otp-send`, `secure-upload-otp-verify`, `upload-complete`, `upload-start`, `get-customer-files`. Each needs per-function inspection (some read session_token from Authorization header, which is structurally incompatible with the publishable-key envelope pattern — they need both `verify_jwt: false` AND a frontend refactor to put session in body).

### 2026-05-14 — Sentry DSN env var must use the framework prefix; Netlify needs explicit clear-cache rebuilds

- **Decision:** The browser-facing Sentry DSN env var on each site uses the prefix the build tool actually inlines:
  - **Vite apps** (`apps/vendor`, future `apps/recruitment`): `VITE_SENTRY_DSN`. Only `VITE_*` is exposed via `import.meta.env`.
  - **Next.js apps** (cethos.com at `D:\cethos\main_web`): `NEXT_PUBLIC_SENTRY_DSN`. Only `NEXT_PUBLIC_*` is exposed to the browser bundle.
  - Server-side (Next.js edge + node runtimes, future Deno edge functions): `SENTRY_DSN` (no prefix).
- **Rationale:** PR #153 (2026-05-14) instrumented `apps/vendor` with Sentry and shipped. Live Sentry recorded **zero events for ~5 hours** because the DSN was stored in Netlify as `NEXT_PUBLIC_SENTRY_DSN` — a name borrowed from the cethos.com Next.js project. Vite ignored it, `import.meta.env.VITE_SENTRY_DSN` resolved to empty string, `Sentry.init({ enabled: !!dsn })` initialized disabled. Renamed to `VITE_SENTRY_DSN` + clear-cache redeploy → events flowing.
- **Netlify cache gotcha — related lesson:** A plain "Trigger deploy" with no commit change reuses cached build output ("All files already uploaded by a previous deploy with the same commits"). Env-var changes don't take effect until **Clear cache and deploy site** runs. Same trap that motivated commit `27aea53` ("force netlify rebuild — prior deploy of #151 hit stale build cache and produced identical bundle hash"). CLI equivalent: `netlify api createSiteBuild --data {"site_id":"...","clear_cache":true}`.
- **Status:** active.
- **Affects:** [apps/vendor/src/lib/sentry.ts](apps/vendor/src/lib/sentry.ts), [apps/vendor/.env.example](apps/vendor/.env.example), Netlify env vars on sites `cethos-vendor` (vendor.cethos.com, `9da179be-b32b-4168-afb1-ee89d806b1a7`) and `cethosweb` (cethos.com, `ad8cf6de-4e40-4e8a-a5e6-66357db61e9f`), and any future Vite app added under `apps/`.
- **Outstanding:** `SENTRY_AUTH_TOKEN` is empty in Netlify on `cethos-vendor` → `sentryVitePlugin` can't upload source maps, so stack traces in Sentry point at minified positions like `index-XXXX.js:32`. Setting that token + one more clear-cache deploy fixes it. Same check pending on `cethosweb`.

### 2026-05-12 — Vendor broadcast email transport: Brevo, not Mailgun
- **Decision:** Broadcast email to past-working vendors (announcements, opt-in changes, recruitment-pool comms) sends via **Brevo**, not Mailgun. The reusable helper is `supabase/functions/_shared/brevo.ts → sendBrevoRawEmail()`, which supports per-send `sender`, `replyTo`, `tags`, custom `headers` (for List-Unsubscribe), and returns `{ sent, messageId?, reason? }`.
- **Rationale:** Mailgun's MAILGUN_DOMAIN binds the From address to a single configured value (`noreply@vendors.cethos.com`). Per-send From override isn't supported at the API-key level. Broadcasts need sender flexibility — e.g., the TMS-migration announcement sends from `Cethos Solutions Inc. — Vendor Manager <recruiting@vendors.cethos.com>`. Brevo accepts any verified sender per request, which is exactly the model we need. `_shared/notify-counter.ts` was already shipping vendor counter-offer emails via Brevo in production, so this isn't a new dependency.
- **What stays on Mailgun:** transactional recruitment-pipeline emails (V1–V17). The split is **Brevo = broadcast/operational sends with custom sender**, **Mailgun = recruitment pipeline with the fixed CVP-Vendor-Portal identity**.
- **Status:** active.
- **Affects:** `supabase/functions/cvp-tms-migration-send/index.ts` (uses Brevo), any future vendor broadcast/operational edge function, `supabase/functions/_shared/brevo.ts` (extended this session with replyTo/tags/headers/messageId return). MAILGUN-SETUP.md's "deprecate after 1 week of Mailgun" note is **withdrawn** — Brevo stays.

### 2026-05-12 — Supabase Edge Functions can't serve HTML
- **Decision:** Never try to serve user-facing HTML pages directly from a Supabase Edge Function. The Supabase gateway force-rewrites the response `Content-Type` to `text/plain`, adds `x-content-type-options: nosniff`, and applies `Content-Security-Policy: default-src 'none'; sandbox` — by design, to prevent the supabase.co domain from being used for phishing pages. Setting Content-Type via `new Headers()` or a plain object both get overridden. This is enforced at the gateway, not the runtime, so there's no Deno-level workaround.
- **Pattern:** Edge functions for any user-facing page should either (a) 302 redirect to a real page on `vendor.cethos.com` / `cethos.com` and host the UI there, or (b) return JSON that a separately-hosted page consumes via fetch. The unsubscribe flow uses pattern (a)+(b) combined: edge function GET → 302 to vendor.cethos.com/unsubscribe; the React page calls back POST → JSON.
- **Status:** active.
- **Affects:** All edge functions that face an end-user via mail-client click, public URL share, etc. `cvp-unsubscribe` was redesigned this session to follow the pattern.

### 2026-05-12 — Vendor opt-outs are token-based one-click, never reply-parsing
- **Decision:** Vendor unsubscribe is a one-click flow using the vendor's UUID as the token in the link (`https://vendor.cethos.com/unsubscribe?token=<vendor_uuid>`). The form captures an optional reason (enum: `too_many_emails`, `not_relevant`, `no_longer_translator`, `never_signed_up`, `other`) plus optional free text. RFC 8058 List-Unsubscribe-Post is also wired up so Gmail/Yahoo native unsubscribe buttons work as one-tap. **Reply-to-unsubscribe is explicitly rejected** — it forces a human at `vm@cethos.com` to act on every opt-out, defeats Gmail's bulk-sender compliance requirements, and produces an unstructured audit trail.
- **Storage:** `cvp_vendor_email_opt_outs` (PK vendor_id, columns email, opted_out_at, source, reason, reason_text, broadcast_tag, user_agent, ip_address). Broadcast senders **must** check this table before each send and mark queue rows `suppressed` on hit.
- **Status:** active.
- **Affects:** `cvp-unsubscribe` edge function, `apps/vendor/src/components/unsubscribe/UnsubscribePage.tsx`, every future vendor-facing broadcast must gate on `cvp_vendor_email_opt_outs` and include the standard footer + `List-Unsubscribe` header pair.

### 2026-05-11 — QMS lives in `qms` schema; Documents-folder briefing is superseded by prod
- **Decision:** The ISO 9001/17100/18587/18841/NSGCIS conformance layer lives in the `qms` Postgres schema (already built April 28-30, 2026 over 10 migrations). The Phase 1 design in `D:\cethos-vendor\Documents\claude-code-prompt-cethos-qms-phase-1.md` (dated 2026-05-11) describes Phase 1 as work-to-be-built — but that's stale: Phase 1 shipped two weeks earlier and the prod schema is more sophisticated than the briefing describes. Treat the Documents-folder briefing as historical context; use `docs/qms/README.md` and the `20260428*_qms_phase1_*.sql` migration files as the source of truth.
- **Rationale:** Discovered during attempted PR #65 apply on 2026-05-11. The qms schema already existed in prod with 142 active assignment_eligibility_events, hash-chained audit log, language code aliases (141 rows), and service-ISO mapping (42 rows). PR #65 was reverted as a regression.
- **What's actually in prod:** `qms.role_types` (4), `qms.competence_bases` (7), `qms.evidence_types` (16), `qms.subject_matters` (32), `qms.interpreter_modes` (6), `qms.role_assignments`, `qms.config`, `qms.policy_versions`, `qms.role_qualifications`, `qms.competence_evidence`, `qms.subject_matter_qualifications`, `qms.interpreter_mode_qualifications`, `qms.language_pair_qualifications`, `qms.professional_experience`, `qms.nda_agreements`, `qms.qualification_audit_log`, `qms.performance_events`, `qms.language_code_aliases`, `qms.service_iso_requirements`, `qms.assignment_eligibility_events`. Plus 11 views, 1 materialized view, 16 functions, `qms-evidence` storage bucket. The `public.qms_check_assignment(...)` RPC is the entry point for assignment-flow edge functions.
- **Column-name traps for future work:** `withdrawn_reason` (not withdrawal_reason), `proficiency` (not proficiency_level), `revoked_reason` (not revoke_reason), `employer_or_client` (not employer_client), `re_qualification_due timestamptz` (not date), audit log `id bigint` (not uuid), role assignments keyed to `auth.users.id` (not staff_users.id).
- **Status:** active — repo aligned with prod on 2026-05-11.
- **Affects:** all QMS work, supabase/migrations/20260428*_qms_phase1_*.sql, supabase/migrations/20260430183*_qms_phase1_*.sql, docs/qms/README.md, the QMS-touching call sites in `find_matching_vendors`, `direct_assign`, `offer_vendor`, `offer_multiple`, `counter_offer_accept`, `cvp_approve_application` edge functions.

### 2026-05-11 — Apply migrations via supabase MCP, not just `supabase db push`
- **Decision:** When a session applies DDL directly to the Supabase project via the MCP `apply_migration` tool, the resulting migration **must also be checked into `supabase/migrations/` with the exact same version timestamp**. The migration history in `supabase_migrations.schema_migrations` and the repo's migration files are dual sources that must agree.
- **Rationale:** The April 28-30 QMS Phase 1 work applied 10 migrations via MCP but did not back-fill them into the repo. This caused a silent schema/repo divergence that was only caught two weeks later when a new session designed a regressed Phase 1 from scratch.
- **How to apply:** After every `apply_migration` MCP call, immediately write the same SQL body to `supabase/migrations/<version>_<name>.sql` and commit it as part of the same PR.
- **Status:** active.
- **Affects:** any session that uses Supabase MCP DDL tools (`apply_migration`, `deploy_edge_function`, etc.).

### 2026-05-05 — Project glossary + style guide labelled in Reference Materials
- **Decision:** When `vendor-get-job-detail` returns reference files tagged with `source: "project_glossary"` or `source: "project_style_guide"` (Phase 5 in the portal app), the vendor `JobDetailModal` shows a small green source badge ("Project glossary" / "Project style guide") above the file row so the vendor can spot project-level assets vs per-quote references at a glance.
- **Status:** active — wired alongside `vendor-get-job-detail` v30.
- **Affects:** `apps/vendor/src/components/jobs/JobDetailModal.tsx` reference files section.

### 2026-05-05 — Vendor job detail surfaces internal project number
- **Decision:** Vendors see `PRJ-YYYY-NNNNN`, prior task count for the same project, and project-level vendor notes on the job detail. The client-supplied `client_project_number` stays internal-only and never reaches vendor-facing surfaces.
- **Rationale:** Continuity context for recurring business work without exposing client-supplied identifiers.
- **Implementation:** `vendor-get-job-detail` edge function (v29) fetches `internal_projects.project_number` + `vendor_notes` and counts sibling orders when the underlying order has `internal_project_id`. Returned as a top-level `project` field on the response. JobDetailModal renders a teal banner section between Order Info and Language & Rate.
- **Status:** active — deployed to `lmzoyezvsjgsxveoakdr` 2026-05-05.
- **Pending:** glossary / style guide file surfacing once portal-side asset upload exists. (Customer-name anonymization is explicitly not pursued — confirmed 2026-05-05; see `cethos_app_figma_design_v1/memory/decisions.md`.)
- **Affects:** `vendor-get-job-detail` edge function, `apps/vendor/src/api/vendorJobs.ts`, `apps/vendor/src/components/jobs/JobDetailModal.tsx`.

## 2026-06-29 — Portal version number + release notes (vendor + recruitment apps)

Mirror of the admin/customer change (admin repo PR #1261) for the IQVIA software-description ask: bake a published version + build provenance + release notes into both apps in this repo. Branch `feat/portal-version-tracking`, off origin/main.

Per app (`apps/vendor`, `apps/recruitment`), same pattern: `src/lib/releaseNotes.ts` is the single source of truth (CalVer `YEAR.MONTH.PATCH`, newest first; started **2026.6.0**); `src/version.ts` re-exports version + build SHA/date injected by `vite.config.ts` `define` (git short SHA via execSync, try/catch); global decls in `src/vite-env.d.ts`.

- **apps/vendor (full):** `VersionBadge` in the `VendorShell` footer, public `/about` `AboutSoftware` page (plain-English description + version/build/env + release-notes timeline), one-time `WhatsNewModal` (localStorage `cethos_vendor_portal_seen_version`). Brand teal `#0F9DA0`.
- **apps/recruitment (lite):** version bar in `Layout` + public `/about` page. No "What's new" popup (one-visit token funnel). Uses `cethos-*` tailwind tokens.

Each app reports its OWN build SHA and keeps its OWN releaseNotes, but shares the CalVer scheme with the admin/customer portal. To bump: prepend a `RELEASE_NOTES` entry in that app's `releaseNotes.ts`. Verified both via preview (DOM-inspected; version/build/date/env render, no console errors).

## 2026-06-29 — Release note + version bump enforced per PR (CI gate)

Change-control rule (IQVIA / ISO 17100): every PR that changes app source must bump the version + add a release-notes entry, so the running version always maps to a written change record. Enforced via CI, not just documented:

- **CI gate (blocking):** `.github/workflows/require-release-note.yml` — on PRs to main, checks each app: if `apps/vendor/src/**` (or `apps/recruitment/src/**`) source changed (excluding tests) without the matching `releaseNotes.ts`, fails. Must be set as a REQUIRED status check in branch protection on `main`.
- **Convention:** added to CLAUDE.md Absolute Rules.
- When vendor/recruitment bump, also update the admin repo's `client/lib/portalRegistry.ts` ("All Cethos systems" overview). Mirror of admin repo PR #1265.

---

## 2026-07-08 — My Interviews: blinded participant messaging + meeting link (Phase 6, v2026.7.2)

`vendor-interviews` v2 adds a `message` action: the moderator messages some/all confirmed participants of their upcoming session; the fn relays per recipient via Brevo from participants@cethosresearch.com with reply-to that same staff mailbox — moderator never sees participant emails/phones (GDPR: signups carry health data), participant never sees the moderator's address, staff get a copy of every batch (rp_config staff_notify_emails). Audit: one `rp_moderator_messages` row per recipient (admin-repo migration 20260708210000), batch_id per compose, relayed_at/relay_error markers. `list` now returns meetingLink (first non-null among the slot's bookings — focus groups share one link), canMessage (confirmed>0 && end_at in future), and grouped message history. UI: MessageComposer panel with recipient checkboxes, blinding notice, 2000-char cap; Join meeting button. Localized chrome for en/de/fr/it/cs/pl/ja/th, fallback en. Guards: ownership, ≤20 batches/slot/day, session not ended.

---

## 2026-07-09 — My Interviews: interview documents (Phase 6b, v2026.7.3)

`vendor-interviews` v3: `list` returns per-session `files` from the CETHOS-side `rp_interview_shares` (staff "Send files" uploads to the private `interview-shares` bucket) with fresh 7-day signed URLs (cap 30 newest, deduped by path; blinded — no recipients/messages). `message` accepts `attachPaths`, validated strictly against that study's shared files — moderators cannot upload; they can only re-share staff-approved translated documents. Participant emails get localized "Files (links valid 7 days)" sections; audit rows record file_names/file_paths (columns added by admin-repo migration 20260709000000; insert omits the keys when no files so plain messages survive a pre-migration deploy). UI: file chips on the session card + "Attach interview documents" checkboxes in the composer; files-only sends allowed.

## 2026-09-16 — Vendor portal Netlify → Vercel migration (repo side)

Driver: Egyptian ISPs block Netlify's shared edge IPs, so vendors in Egypt cannot reach vendor.cethos.com at all. Same migration direction as the admin portal (on Vercel since July).

Shipped: `apps/vendor/api/sb.ts` (single Vercel function adapting all 43 Netlify Functions via a route map — handlers unchanged), `.js` extensions on all 144 relative imports under netlify/functions (Vercel runs TS functions as unbundled native ESM; Netlify esbuild resolves .js→.ts so its build is unaffected), `apps/vendor/vercel.json` (vite build, /sb rewrites, security headers ported from netlify.toml, 60s/1024MB for api/sb.ts, region iad1), root `vercel.json` with git.deploymentEnabled=false (kills the always-erroring repo-root `cethosvendorportal` Vercel project; per-app projects read their own config).

KEY LESSONS: (1) Vercel preserves the ORIGINAL path in req.url on rewrites — the adapter parses /sb/<name> from req.url, not /api/sb. (2) Vercel's body helper pre-parses JSON into req.body — the adapter re-serializes to the raw string handlers expect. (3) The Vercel MCP connector could initially see the team but ZERO projects (list empty, get 404 by exact ID) — projects created BY the connector are accessible; pre-existing ones need the OAuth grant widened.

Cutover checklist (user/dashboard): create Vercel project root=apps/vendor (done via MCP if possible), add env vars copied from Netlify site cethos-vendor (runtime: DB_*, SUPABASE_URL, SUPABASE_JWT_SECRET, VENDOR_JWT_PRIVATE_KEY, VENDOR_JWT_PUBLIC_JWK, TRUSTED_DEVICE_DAYS, BREVO_*, MAILGUN_*, ADMIN_PORTAL_URL, VITE_VENDOR_URL; build: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, and SENTRY_DSN or VITE_SENTRY_DSN — VITE_AUTH_BASE is NOT needed: /sb calls are hardcoded relative on non-localhost hosts), verify /sb/auth-check on the vercel.app URL, attach vendor.cethos.com, flip DNS, then decommission Netlify site cethos-vendor (ignore-skip its builds first, like the admin repo's netlify.toml). Session cookie Domain=.cethos.com — unaffected by the host move.

### 2026-09-16 addendum — Vercel ESM canary PROVEN + connector scope fixed

- Canary deployment (throwaway project `cethos-esm-canary`) confirmed live by Raminder: `api/test` returned `{"ok":true,"greet":"hello-from-ts-via-js-specifier","pool":"function"}` — Vercel's unbundled-ESM TS function pipeline resolves `.js`-specifier imports of TS files outside `api/`, and pg's CJS named import works from ESM. The /sb port mechanism is proven on the real runtime. The canary project can be deleted.
- Vercel MCP connector re-authorized with project scope: all team projects now readable (the earlier grant allowed writes but 404'd every read — the fix was the scope selector on Vercel's OAuth consent popup during the claude.ai connect flow, NOT the Vercel Integrations page, where OAuth apps never appear).
- `cethos-vendor` project (prj_pZu4RrUnKfgjFs1EnuWFaIHAhprW): git link to ssraminder/cethosvendorportal confirmed; ZERO deployments as of this writing (creation-time deploy never triggered), no domains, env vars unset. This commit's merge to main doubles as the trigger for the first git deployment.

### 2026-09-16 addendum 2 — env-var corrections + SENTRY_DSN bridge

- CORRECTION: `VITE_AUTH_BASE` is NOT required anywhere in prod. Every /sb call uses a hardcoded relative "/sb" base whenever hostname !== localhost (vendorJobs/vendorInvoices/vendorPurchaseOrders/vendorSso etc.); VITE_AUTH_BASE is a local-dev override only. FUNCTIONS_BASE falls back to `${VITE_SUPABASE_URL}/functions/v1` exactly as on Netlify. Netlify never had VITE_AUTH_BASE set. Rule: mirror Netlify env 1:1, invent nothing.
- `VITE_SUPABASE_ANON_KEY` IS required at build time (src/lib/env.ts throws without it) — it was missing from earlier checklists because the functions-side grep can't see frontend-only vars.
- Raminder couldn't add VITE_SENTRY_DSN in the Vercel UI and added SENTRY_DSN instead. Vite only embeds VITE_-prefixed vars, so vite.config.ts now bridges: `import.meta.env.VITE_SENTRY_DSN` is defined from VITE_SENTRY_DSN ?? SENTRY_DSN ?? ''. Sentry init is `enabled: !!dsn`, so a missing DSN just disables Sentry — never fatal. Never bridge SENTRY_AUTH_TOKEN or other secrets this way.

## 2026-09-17 — Vendor portal Vercel cutover COMPLETE — Egypt unblocked

vendor.cethos.com now serves from Vercel (project cethos-vendor): DNS CNAME → vercel-dns (216.150.x), domain attached, TLS live. Full e2e sweep of ALL 43 /sb functions on the live domain: 43/43 healthy — correct validation/auth JSON from every handler, JWKS serving the real EC key (kid vendor-2026-05-12), lookup-tax-rate answering with live Postgres data, auth-logout clearing the .cethos.com cookie, and the storage/invoice group relaying genuine upstream responses from api.cethos.com through the /sb passthrough.

Cutover gotchas hit (remember for the recruitment app's migration):
- Vercel env vars only apply to deployments created AFTER the change — always Redeploy after adding vars (Netlify rebuilds automatically; Vercel does not).
- `SUPABASE_URL` (runtime) = **https://api.cethos.com** (the Supabase custom domain), NOT the .supabase.co URL: storage.ts mints browser-facing signed URLs from it, and .supabase.co is blocked in exactly the regions this migration serves. Distinct from VITE_SUPABASE_URL (build-time). Missing it 500s the 7 storage/edge-proxy functions (upload-cv, list-cvs, get-invoices, get-invoice-pdf, get-purchase-orders, raise-invoice, submit-invoice) while everything else works.
- Adding a domain to Vercel is TWO steps: DNS record AND Settings→Domains attach. DNS alone = outage (Vercel edge receives traffic it can't route; Netlify already out of the loop). Happened here for ~30 min.
- Vercel deployment-protection deploymentType "all" ALSO gates custom domains (SSO redirect for real users!) — the correct standard setting is "prod_deployment_urls_and_all_previews". Briefly self-inflicted here.

This commit adds `ignore = "exit 0"` to apps/vendor/netlify.toml — the cethos-vendor Netlify site skips all builds (same pattern as the admin repo's netlify.toml). Do NOT touch the root netlify.toml: the cethosvendorportal Netlify site still serves join.cethos.com. Remaining manual cleanup: delete Netlify site cethos-vendor + Vercel projects cethos-esm-canary (throwaway canary) and optionally cethosvendorportal (git deploys disabled via root vercel.json); recruitment app (join.cethos.com) migration is a future change (create Vercel project with Root Directory apps/recruitment — its vercel.json from PR #332 is ready).

### 2026-09-17 incident — VITE_AUTH_BASE=/sb broke ~20 direct-edge-function features post-cutover (RESOLVED)

During env setup, VITE_AUTH_BASE=/sb was added to the Vercel project (following an instruction later corrected in this session). ~20 frontend modules call Supabase Edge Functions directly via `${FUNCTIONS_BASE}/<fn>` (vendor-deliver-step, vendor-counter-offer, vendor-upload-cv/photo/certification, vendor-raise/submit-invoice fallbacks, vendor-interviews, vendor-roster-*, ISO quiz/evidence, CAPA, bug reports, client declarations, Airwallex bank form, references). With the override baked in, all of them hit /sb/<edge-fn-name> — paths absent from the 43-route adapter map — and 404'd for ~2.5h after cutover. Detected via a real user's /sb/vendor-interviews 404 in Vercel runtime logs. Fix: VITE_AUTH_BASE deleted from Vercel env + redeploy (bundle index-aaGYmksN.js, 01:35 UTC); verified by rebuilding locally with identical env — FUNCTIONS_BASE compiles to https://api.cethos.com/functions/v1 and zero /sb/vendor-* strings remain in the bundle. RULE: the Vercel env must mirror Netlify EXACTLY — no additions, however plausible.

OPEN ENHANCEMENT (user to approve): add a catch-all to apps/vendor/api/sb.ts that passes unknown /sb/<name> through the existing _lib/edge-proxy helper to api.cethos.com/functions/v1/<name>. Would make ALL edge-function calls same-origin, fixing those ~20 features for vendors in regions that block direct api.cethos.com browser calls (Pakistan confirmed 2026-05-16) — a gap that also existed on Netlify.

## 2026-09-28 — Vendor invoicing dark since 17 Sep: client/server contract split (FIXED, v2026.9.4)

**Symptom.** Five vendor bug reports 18–27 Sep on `/purchase-orders` ("unable to submit invoice", "no option to re-submit", Tiziana Dandoli's "Unable to reach the server"), plus Cognify Translations chasing by WhatsApp. `cvp_payments` submissions: 27 on 16 Sep, then effectively zero — only 2 (Brijesh Naik, 23 Sep) via the legacy `vendor-submit-invoice` path. `vendor_terms_acceptances` had **0** `accept_self_billing` rows and `cvp_payments` had **0** `approval_mode='auto_po_matched'` rows — the new flow had never once produced an invoice.

**Root cause.** PR #359 (branch `claude/multi-project-invoice-uploads-8drayo`, opened 2026-09-17 04:27 UTC, still draft) rewrote `vendor-raise-invoice` to take JSON `{ po_ids[], vendor_invoice_number, charges_tax, accept_self_billing }` and `vendor-get-purchase-orders` to gate on `cvp_invoice_lines` + approved payables. Both were **deployed to prod at 04:19/04:23 UTC — before the PR was opened and without merging**. The PR body says "the UI still calls the old multipart endpoint, so this is not user-visible until the screens land" — wrong: the old screen calls the *same* endpoint. The old client's multipart body parses as `{}` on the new function → `po_ids = []` → 400 "Select at least one purchase order" (and on the Vercel /sb adapter multipart doesn't survive at all — zero requests ever reached the function after the author's own tests). Same-day Vercel cutover (17 Sep) muddied the picture, which is why it read as "network".

**Fix (this PR).** Cherry-picked #359's commit so the repo finally reflects the deployed functions, then shipped the client for the new contract: `vendorPurchaseOrders.ts` posts JSON (no upload), `PurchaseOrderList.tsx` is a multi-PO picker constrained to one billing entity + one currency with a bottom "Raise invoice" panel (invoice number, date, tax toggle, self-billing acceptance). `vendor-get-purchase-orders` now also returns `self_billing { version, title, content, accepted, accepted_at }` from `service_terms` / `vendor_terms_acceptances` so the page shows the agreement text from the DB and asks exactly once (428 from the service still re-reveals it). `vendor-get-invoice-pdf` now signs from `vendor-invoices` for `generated/…` paths (generate-vendor-invoice writes there; the function only knew `vendor-deliveries`, so every generated PDF download would have 500'd — `invoice_pdf_path` was NULL on all rows, so nothing legacy depended on the old bucket).

**Deploy.** `supabase functions deploy vendor-get-purchase-orders --no-verify-jwt` and `… vendor-get-invoice-pdf --no-verify-jwt` from this repo. `vendor-raise-invoice` is unchanged from deployed v47. Vercel builds the client on merge.

**Shipped 2026-09-28 (same session).** PR #360 squash-merged to main as `46bc400` at 21:14 UTC. Edge functions deployed via Supabase MCP (verify_jwt off): `vendor-get-purchase-orders` **v47**, `vendor-get-invoice-pdf` **v104** (21:14 UTC). Vercel production deployment `dpl_c8yVEPjQ5d1iEahms3dVCLHdRr22` READY for `46bc400`; live bundle `/assets/index-CLinkuXF.js` on vendor.cethos.com contains the new picker copy, `accept_self_billing`, `SELF_BILLING_NOT_ACCEPTED` and version `2026.9.4`, and no longer contains the old upload form (`apply_gst` / "Attach your invoice document" absent). **Not yet verified: a real vendor round-trip** (raise → `cvp_payments.approval_mode='auto_po_matched'` row + `vendor_terms_acceptances` row + PDF download) — this sandbox cannot reach api.cethos.com / vendor.cethos.com directly and no vendor had loaded the new page by 21:18 UTC. Watch `cvp_payments` for the first `auto_po_matched` row and the `vendor-raise-invoice` function logs; #359 left open as superseded (draft, base moved) for Raminder to close.

**Rules this adds.**
- Deploying an edge function whose request contract changed is a client change: never deploy ahead of the screen that calls it, or keep the old body shape accepted until the screen ships. "Not user-visible until the screens land" is only true when the endpoint name changes too.
- A PR that says "deployed vN" must be merged in the same session (repo reflects prod) — #359 sat as a draft for 11 days while prod ran its code.
- Bug reports on `/purchase-orders` had no owner: 5 sat `new`. Check `bug_reports` at session start (admin CLAUDE.md rule).

**Not fixed here (admin side).** 74 approved `vendor_payables` across 44 vendors ($5,319) have no `vendor_purchase_orders` row because `vendor_po_autosend=false` since 22 Jun and staff didn't generate one — those vendors still have nothing to invoice (Cognify: 26-00625-ESUS-CD-01 and ENCA-CD-02, $600 each, approved 22 Sep). Tracked in the admin repo memory.

## 2026-09-30 — Vercel /sb adapter dropped isBase64Encoded → every edge-proxy route unreadable since the 17 Sep cutover (FIXED, v2026.9.5)

Found while running the live e2e for v2026.9.4 through the real path (pg_net → `https://vendor.cethos.com/sb/get-purchase-orders`): HTTP 200, `Content-Type: application/json`, body = **base64 text** (`eyJzdWNjZXNz…`). `_lib/edge-proxy.ts` (and `upload-cv.ts`) return `{ body: base64, isBase64Encoded: true }` — a Netlify convention Netlify decoded on the way out. `apps/vendor/api/sb.ts` typed `SbResult` without that flag and did `res.end(out.body)`, so since the Vercel cutover (17 Sep ~01:00 UTC) the browser has received base64 under a JSON content-type on **get-purchase-orders, raise-invoice, get-invoice-pdf, submit-invoice and upload-cv**; `res.json()` throws → the client's catch shows "Couldn't reach the server. This is usually a network or VPN issue". That is Tiziana Dandoli's 18 Sep report verbatim, and it is why the Purchase Orders page never rendered for anyone after the cutover — the JSON-contract split fixed in v2026.9.4 was the *second* wall behind it. The 17 Sep "43/43 healthy" sweep checked status codes and saw "genuine upstream responses" without decoding the bodies.

Fix: `SbResult.isBase64Encoded?: boolean`; `res.end(Buffer.from(body, "base64"))` when set. `get-invoices` has its own handler returning a plain string and was never affected (Invoices page kept working, which hid the pattern).

Rules: (1) after a hosting move, verify a JSON endpoint by **parsing the body**, not by status code; (2) any adapter that wraps Netlify-style handlers must honour `isBase64Encoded` both ways. OPEN: inbound multipart through the Vercel adapter (`upload-cv`) is read as UTF-8 text by `readRawBody` — binary uploads are likely corrupted; not exercised here.

## 2026-11-16 — One client per vendor invoice, neutral client label (v2026.11.0)

- Raminder: "customer name is important on each invoice ... make sure they are able to invoice projects belonging to one customer in one batch". Asked whether vendors see the real name, he chose **neutral label**.
- `vendor-get-purchase-orders` returns `client_group { code, label }` per PO; `vendor-raise-invoice` refuses a batch spanning clients (`MIXED_CLIENT`, 422). Client = `customers.company_id` when set, else the customer row. Label = "Client " + 4 chars from SHA-256 of that key: stable, not reversible, never the name.
- The picker groups by Cethos company + client + currency. Staff see the real customer on Vendor Invoices in the admin portal (admin v2026.11.51, `manage-vendor-payments` action `invoice_customers`, derived at read time, nothing stored on the invoice).
- Not changed: invoices raised before this can still mix clients; the invoice PDF does not print the client label.

## 2026-12-15 — Vendor profile fields auto-save (v2026.12.0)
Four vendor bug reports (Jul–Nov 2026) said currency / VAT / years of experience "won't save". Console logs showed no update-profile call at all: vendors changed the value but never clicked the small tick. Decision: drop-down fields (currency, country, province) save on pick; text fields save on blur; Escape/cross still cancel; a short "Saved" note confirms. Approved by Raminder ("check bugs and fix").

## 2026-12-15 — Narrated lesson videos in vendor trainings (vendor v2026.12.1)

- **Decision (Raminder, 15 Dec):** training courses move from text-only lessons to narrated, Coursera-style lessons. A lesson's `content_blocks` may now start with a `video` block (animated slides + ElevenLabs narration, captions, transcript).
- **How it works:** `apps/vendor/src/components/trainings/LessonVideo.tsx` is a copy of the admin repo's `client/pages/admin/trainings/LessonVideo.tsx`; change both together. Narration audio is generated on the admin side (edge function `training-narrate`, staff only) and stored in the public bucket `training-media`; the vendor portal only plays it. `vendor-get-training-detail` passes video blocks through unchanged.
- **CSP:** `media-src` for the Supabase storage host was added to `apps/vendor/netlify.toml` and `vercel.json`; without it the audio is blocked (default-src 'self').
- **First use:** CD Interviewer Certification, lesson 1. Scripts for the other lessons and a presenter video are still to come.

## 2026-12-15 — Presenter window in lesson videos (vendor v2026.12.2)

- **Decision (Raminder, 15 Dec):** lesson videos show an AI-generated presenter (fictional face, HeyGen Avatar 6 Turbo, lip-synced to the existing narration) in the bottom right corner; trial on lesson 1 of the CD Interviewer Certification first.
- **How it works:** a scene may carry `presenter_url` (MP4 in the public `training-media` bucket). `LessonVideo.tsx` plays it muted and keeps it in step with the narration audio. Clips are attached from the admin lesson page (edge function `training-narrate`, action `attach_presenter`). The file stays a copy of the admin repo's; change both together.

## 2026-12-15 — Course questions (vendor v2026.12.3)

- **Decision (Raminder, 15 Dec):** learners ask questions under each lesson (not in a separate place) and may choose to make a question visible to everyone taking the course, without author details.
- **How it works:** `LessonQuestions.tsx` calls the admin-repo edge function `training-questions`. An AI tutor (Claude, course material only) answers at once; uncovered questions and "not helpful" answers go to the staff page Trainings > Course questions. A shared question appears to others only after staff approve it, as "question + answer" with no name. Off by default per course (`cvp_trainings.questions_enabled`).

- 2026-12-15 — Lesson video scene kind "document" (vendor 2026.12.4): example documents with numbered highlight marks. vendor-get-training-detail now also signs `scenes[].docs[].storage_path` (private bucket training-assets-private) inside video blocks. LessonVideo.tsx stays a copy of the admin file.

## 2026-12-21 — Agency application: billing currency field restored
- Since admin v2026.7.171 (18 Jul 2026), `cvp-submit-application` rejects agency payloads without `rateCurrency` ("Select a billing currency."), but the recruitment AgencyForm never got the field. Result: zero agency applications from 19 Jul to 21 Dec (39 in Jun, 13 in Jul). Reported by an applicant via careers@.
- Fix: required "Billing currency" select (RATE_CURRENCIES, no default) in AgencyForm Business Information + `rateCurrency` in agencyBusinessSchema. Recruitment v2026.12.0.

## 2026-12-22 — Vendor CV upload refuses damaged files
- After the upload fix (v2026.12.6), one vendor re-uploaded a file identical to the damaged copy. Raminder approved a check: `vendor-upload-cv` refuses a file that is valid UTF-8 and contains U+FFFD (422, `code: file_damaged`) and tells the vendor to choose the original file. Nothing is stored and the current CV stays current.
- Edge function only, so no portal version bump. The repo copy also regained the source .docx cleanup that was already live.

## 2026-12-29 — Onboarding re-checks must not unmount the page (vendor v2026.12.10)
- A background re-check (`useOnboardingGate().refresh`) must never show the full-page spinner: on phones the page becomes visible just before the picked file is delivered, and unmounting the file input loses the file silently. Separate from the 17 Sep to 22 Dec CV damage (that was the server upload path).

## 2026-12-30 — Application form drafts stay in the browser (recruitment v2026.12.2)
- An applicant lost all answers on a phone when leaving the form to find a file: nothing was kept across a page reload. Fix: a draft in localStorage (session storage is not guaranteed to survive the phone closing the browser), limited to 2 hours because devices are shared, without consents, signatures, licence numbers or tax IDs. Nothing is sent to the server before submit.

## 2026-12-30 — A blocked submit must always show a message (recruitment v2026.12.3)
- An applicant reported that submitting "was not going through". Server logs had no failed upload or server error in 24 hours, so the cause for that person is not known. The review found that a failed CV upload ended the submit silently; fixed. Uploads that never reach the server leave no trace in our logs.

## 2026-12-30 — The recruitment page must never be blank (recruitment v2026.12.4)
- Nothing outside our own site may block the first paint (no CSS `@import` of fonts), and `#root` always carries a loading or help text until React starts. The applicant's own cause is not confirmed; the same blank page occurs in the builds before and after the two releases of 30 December.

## 2026-12-30 — Two places hold vendor payout details (vendor-get-profile)
- The Airwallex form writes to `vendor_payout_details`; the older form writes to `vendor_payment_info`. Any check for "payment details on file" must look at both, and must never return the details themselves.

## 2026-12-30 — Vendor language lists are sorted in code (vendor v2026.12.11)
- An applicant did not find Haitian Creole in the profile (it was entry 160 of 189, after Zulu) and saved French instead. `LANGUAGES` in `apps/vendor/src/data/languages.ts` is now sorted by group on export, so a new language can be added anywhere in the file.

## 2026-12-30 — Application files are copied into memory when chosen (recruitment v2026.12.5)
- A `File` from a file input only points at the file on the device. If it moves, changes or loses its permission before "Submit", the browser sends nothing and the server logs only the preflight (OPTIONS 200, no POST). Always upload through `lib/fileUpload.ts`.
- To find such cases in the logs, look for an OPTIONS without a POST on the same path; there is no failed request.

## 2026-12-30 — The vendor portal reads its profile from `get-profile.ts`, not from the edge function (vendor v2026.12.12)
- The payment fix of the same day (PR 386) was made in the edge function `vendor-get-profile`. The live portal calls `/sb/get-profile`, which runs `apps/vendor/netlify/functions/get-profile.ts` (served by Vercel), so vendors saw no change. The check is now in that file too.
- Before changing a vendor-facing edge function, look in `apps/vendor/netlify/functions/` for a port. The real calls appear in the Vercel logs, not in the Supabase function logs.

## 2026-12-30 — Bank details only through the Airwallex form (vendor v2026.12.13)
- Raminder: "Payment information, especially the banking information loads the airwallex form". Details in the older fields (`vendor_payment_info`, bank_transfer or wire_transfer) can't be used to pay, so they don't complete the checklist step. On 30 December, 375 vendors (243 active) had only those.
