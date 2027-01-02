# CVP — Development Progress Log

**Document:** `CVP-PROGRESS-LOG.md`
**Project:** CETHOS Vendor Portal (CVP)
**Repo:** cethos-vendor
**Started:** February 18, 2026

---

## How to Use This Document

Claude Code updates this file at the end of every development session.
Format: newest sessions at the top.

---

## Session — January 2, 2027 (welcome page text, vendor v2027.1.2)

- `OnboardingPage.tsx`: the NDA and service agreement steps no longer mention a verification code.

## Session — January 1, 2027 (confirmation out of view after signing, recruitment v2027.1.1)

- `ClinicianNdaSign.tsx`: the page scrolls to the confirmation after signing.

## Session — January 1, 2027 (signing without a code, vendor and recruitment v2027.1.0)

- `NDAPage`, `OnboardingPackagePage`: the code step is gone. New `AgreementSignForm` with prefilled details; the signed PDF comes from `/sb/signed-copy` instead of being built in the browser.
- `sign-nda`, `sign-onboarding-package`, `sign-onboarding-by-token` save through the database function `record_agreement_signature()` (admin repo). `get-agreement-status` returns the consent text and the details we hold.
- Recruitment: `NdaGate`, `ClinicianNdaSign` and the clinician form show the same consent text; the first two show the details.
- Needs the admin repo's migration and edge functions first.

---

## Session — January 1, 2027 (NDA code needed two clicks, vendor v2026.12.17)

- An applicant (APP-26-2848) waited for an NDA code that never came. No code was ever requested: "Email me a code" only opened a second button, "Send code". `NDAPage` and `OnboardingPackagePage` now send on the first click.
- Switching between email and phone keeps a code that was already sent, so it can still be entered (a new request within 60 seconds is refused).

## Session — January 1, 2027 (Languages missing on the profile, vendor v2026.12.17)

- Elizabeth Gyebi (APP-27-3860) could not choose Twi. `data/languages.ts` lacked 13 languages that the application form accepts. Added, together with PR 389 (six African languages), which this replaces.

## Session — December 31, 2026 (Invisible buttons in old browsers, vendor v2026.12.16)

- A vendor's screenshot showed the sign-in page without the "Verify code" button. Tailwind 4 writes colours as `oklch()`; browsers before Chrome 111 / Safari 15.4 / Firefox 113 drop them, so `text-white` buttons are white on white. Reproduced by removing these colours from the built CSS; it looks the same as the screenshot.
- `vite.config.ts`: CSS is minified by Lightning CSS with older browser targets, which adds a hex fallback for every colour. Modern browsers show the same pixels as before.

## Session — December 31, 2026 (Enter key on code pages, vendor v2026.12.15)

- A vendor in Kenya could not sign in: 5 email codes, no attempt recorded. On the code step only the "Verify code" button sent the code; Enter did nothing. `OtpInput` now has `onEnter` (login, activation); the NDA and onboarding code fields handle Enter too.
- `OtpInput` ignored a multi-digit value put into one box (keyboard suggestion on a phone). It is now spread over the boxes.
- `update-profile`: decimal years of experience gave a 500 (integer column); now a clear message in the page and a 400.

## Session — December 30, 2026 (CV upload fails in the browser, recruitment v2026.12.5)

- 29–30 Dec: 57 uploads under 12 file names reached the server only as a preflight; the browser never sent the file. Reproduced in Chromium by changing or deleting the chosen file before "Submit" (`ERR_UPLOAD_FILE_CHANGED`).
- `lib/fileUpload.ts`: every chosen file is copied into memory at once, an unreadable file is reported when it is chosen, and an upload without an answer is tried again twice. Used by the CV, company profile, supporting documents and sample report.

## Session — December 30, 2026 (Blank application page, recruitment v2026.12.4)

- An applicant in South Africa saw only a blank page. Two ways to get a blank page were reproduced: the Google Fonts `@import` in `index.css` blocked the page while the font server did not answer, and a script file that fails to load left `#root` empty.
- Font moved to `index.html` (non-blocking), loading and help text inside `#root`, `ErrorBoundary`, and `randomUuid()` for browsers without `crypto.randomUUID`.

## Session — December 30, 2026 (Profile checklist, edge function vendor-get-profile)

- "Add payment information" is ticked when a payout account is on file in `vendor_payout_details` (Airwallex form), not only when `vendor_payment_info.payment_method` is set. 70 vendors were affected.
- "Set your availability" is ticked for "Available" too; it could never be ticked for vendors who are available.

## Session — December 22, 2026 (Acholi on vendor profile, v2026.12.8)

- Added Acholi to `apps/vendor/src/data/languages.ts`.

## Session — December 22, 2026 (Full country list, recruitment v2026.12.1, vendor v2026.12.7)

- Country dropdowns on every application form and on the vendor profile now list every country (Uganda and about 80 others were missing). Existing names unchanged.

## Session — December 22, 2026 (Damaged CV uploads, v2026.12.6)

- `apps/vendor/api/sb.ts`: multipart bodies are passed to the /sb handlers as base64 instead of UTF-8 text, so CV and invoice files reach storage byte for byte (bug 5b31b0cd). Local test through the adapter: old code stored 1.81x the bytes, new code stored an identical file.

## Session — October 6, 2026 (Duplicate invoice guard, v2026.10.0)

Ashish Garg reported the same four of Abhinav Dang's invoices showing twice; Marcus Olu Valdim had the same. Root cause: legacy per-step invoices (May–June 2026, `cvp_payments.step_id` set, no PO, no `cvp_invoice_lines`) are invisible to the lines-only "already invoiced" check, so a PO for the same step could be billed again. Still reproducible on 1 Oct (Osama Elalwany).

- `vendor-get-purchase-orders`: a live `cvp_payments` row on the PO's `workflow_step_id` now maps the PO to that invoice (`already_invoiced`).
- `vendor-raise-invoice`: refuses with `STEP_ALREADY_INVOICED` (409) when any selected PO's step already carries a live invoice.
- Data: 13 legacy duplicates cancelled (`voided_by = dedupe-2026-10-06`, note names the surviving PO invoice). Three paid/paid pairs (Jermaine Delos Santos ×1, Monika Rybak Wolos ×2) left untouched for accounting to confirm.
- Both functions deployed `--no-verify-jwt`. Release note → **2026.10.0**; admin `portalRegistry.ts` updated.

---

## Session — July 16, 2026 (Password auth — Phase 3: frontend, v2026.7.18)

Wired the password + trusted-device UX. Frontend only; backend already landed (Phases 1–2).

- **API** (`src/api/vendorAuth.ts`): `loginWithPassword` + `setPassword` re-routed to the region-safe `/sb` path; `verifyOtp(email, code, remember_device)`; new `listDevices`/`revokeDevice` + `TrustedDevice`/`PasswordLoginResponse` types.
- **`LoginPage.tsx`**: state machine email → (password | OTP) → OTP step-up → set-password (for resets). "Remember this browser" checkbox (off by default, shown only when the vendor has a password). Forgot-password = OTP → set a new password. "Email me a code instead" recovery. Keeps the SMS channel-switch + network-error UI.
- **Profile → new `SecuritySection`**: set/change password + list/revoke remembered browsers ("sign out everywhere"). Uses the public auth-check for `has_password`.
- **Dashboard**: dismissible `PasswordSetupReminder` nudge (opt-in per rollout decision).
- Release note → **2026.7.18**.
- **Verified locally:** whole-app `tsc` clean, `vite build` OK, lint clean on touched files.

**Not locally testable end-to-end:** on localhost the frontend routes auth to the Supabase edge (not the new `/sb` Netlify fns), and the repo isn't `netlify link`ed (no local DB env) → verify on a Netlify **deploy preview**. Admin `client/lib/portalRegistry.ts` vendor entry should bump to 2026.7.18 (separate repo). Policy note: OTP-only login still available for password users (recovery) — making password mandatory is an optional follow-up.

---

## Session — July 16, 2026 (Password auth — Phase 2: trusted devices, backend)

Built the "remember this browser" trusted-device layer. Backend only — still no UI wiring; all changes are additive/backward-compatible so live login is unchanged (the current OTP flow never sends `remember_device`, so nothing new fires).

### Migration — `vendor_trusted_devices` (applied to prod)
`supabase/migrations/20260716120000_vendor_trusted_devices.sql`. Columns: token_hash (SHA-256 of the raw cookie token — raw never stored), vendor_id FK, user_agent, label, created/last_seen/expires_at, revoked_at, rotated_from. Unique index on token_hash; partial index on active rows. RLS enabled (no policies) to match sibling auth tables. Table name = `vendor_trusted_devices` (approved, sibling convention over the `cvp_` rule). Insert/rotate/revoke cycle validated against prod.

### New — `_lib/trusted-device.ts`
`issueTrustedDevice`, `checkAndRotateTrustedDevice` (rotate-on-use), `revokeAllTrustedDevices`, `listTrustedDevices` (marks `current`), `revokeTrustedDevice`. Token = 256-bit `randomBytes`, SHA-256 at rest. Expiry from `TRUSTED_DEVICE_DAYS`.

### `_lib/cookies.ts`
New `cethos_trust_vendor` HttpOnly/Secure/SameSite=Lax/`.cethos.com` cookie + `TRUSTED_DEVICE_DAYS` (env, default 30, clamped 1–90) + read/build/clear helpers. `_lib/session.ts`: added `createSession(vendorId, origin)`.

### Function wiring
- `auth-otp-verify` (**extended, additive**): accepts `remember_device`; on success issues a trusted-device token + sets the trust cookie. Defaults off → no change to current UI.
- `auth-password` (**now issues sessions on the trusted path**): correct password + valid trust cookie → session (no OTP); otherwise `{ needs_otp: true }`. Trust cookie rotates on use. Password is always required — the cookie only skips OTP.
- `set-password`: revokes all trusted devices on password change (forces re-OTP everywhere).
- New `list-devices` + `revoke-device` (`/sb/*`) for Settings → Devices (list / revoke one / sign out everywhere). netlify.toml redirects added.

### Verified
All Phase-2 files typecheck clean; prod DML cycle (insert/active/revoke/delete) validated.

### Next (Phase 3 — frontend)
LoginPage state machine (email → password | OTP → step-up), "Remember this browser" checkbox (off by default) → passes `remember_device` to verify, set/forgot-password screens, Settings→Devices UI, "add a password" reminder, release-note bump (2026.7.18) + admin portalRegistry. Optional policy follow-up: for has_password vendors, disable standalone OTP-only login (make password mandatory) — currently OTP-only remains available as recovery.

---

## Session — July 16, 2026 (Password auth — Phase 1: region-safe backend, not yet wired)

Started the vendor password + "remember this browser" work per `docs/CVP-VENDOR-AUTH-PASSWORD-PLAN.md` (approved: password + periodic OTP; opt-in with a reminder; cadence configurable, default 30d). Phase 1 = backend foundation only — **no UI change, no change to anyone's current login.**

Data check: only **1** of 175 `vendor_auth` rows has a password set, so passwords are effectively greenfield. Standardized on **bcryptjs cost 12** (legacy edge used cost 10; old hashes still verify).

### New — `_lib/password.ts`
`hashPassword` (bcrypt 12), `verifyPassword` (runs a dummy compare on the no-account/no-password path to kill the enumeration timing oracle), `checkPasswordPolicy` (≥10 chars, ≥1 letter, ≥1 number, ≤200). Added `bcryptjs` + `@types/bcryptjs` deps.

### New — `set-password` Netlify fn (`/sb/set-password`)
Region-safe port of edge `vendor-set-password`. Session-gated via `requireSession` (cookie or body token, preserves rotation). First-time set needs nothing extra; changing an existing password is authorized by (1) correct `current_password`, (2) a **verified OTP within 10 min** (the forgot-password path — OTP login proves ownership, then set new password), or (3) `must_reset`. bcrypt 12, policy enforced, `password_set_at`/`must_reset` stamped. (Phase 2 TODO marker to revoke trusted devices on change.)

### New — `auth-password` Netlify fn (`/sb/auth-password`)
Region-safe port of edge `vendor-auth-password`, but **does NOT issue a session** — correct password returns `{ ok, needs_otp: true, email }` (OTP step-up still required). This is the safe default until Phase 2 adds the trusted-device fast-path. Generic 401 on all failures + dummy compare for uniform timing. Not yet wired into the UI.

### Wiring / safety
- `netlify.toml`: added `/sb/auth-password` + `/sb/set-password` redirects.
- No `apps/*/src/**` change → no release-note bump this phase (correct; nothing user-visible). Vendor app + new fns typecheck clean; bcrypt roundtrip verified.
- Live behavior unchanged: `auth-otp-verify` untouched; LoginPage untouched; the legacy Supabase edge password fns remain but are superseded by the `/sb` ports.

### Next (Phase 2)
Trusted-device table + `remember_device` issuance on OTP verify + `auth-password` trust-check/step-up + device list/revoke + auto-revoke on password change. **Blocked on decision:** trusted-device table name (`vendor_trusted_devices` vs `cvp_` prefix).

---

## Session — July 16, 2026 (SMS login OTP fallback)

Added SMS as a fallback delivery channel for the passwordless login code, to help vendors whose email OTP never arrives (a small but real per-recipient email-deliverability tail — ~1–2% of vendors over 30 days requested a code repeatedly and never verified). **Email remains the login identifier**; SMS only changes how the same 6-digit code is delivered, so verification is unchanged.

### Backend — `auth-otp-send` Netlify Function
- New `channel:"sms"` branch (previously rejected with "Only email channel supported"). Reuses the existing `_lib/twilio.ts` `sendTwilioSms` helper already used in prod by `nda-otp-send` (Twilio env `TWILIO_ACCOUNT_SID`/`TWILIO_AUTH_TOKEN`/`TWILIO_FROM_NUMBER` already on Netlify).
- Phone normalized to E.164 (`toE164`, mirrors `interview-voice-confirm`). Returns `no_phone_on_file` (400) when there's no usable number, so the UI can fall back to email.
- Rate limit changed from global-per-vendor to **per-channel** (60s), so a vendor can switch email→SMS immediately.
- OTP row still stores `email`, so `auth-otp-verify` (keys on email) is unchanged; code stays hashed+salted at rest.

### Frontend — `LoginPage.tsx`
- Captures `has_phone` from `checkVendor`; the code-entry step shows "Text me the code instead" (SMS) when a phone is on file, plus "Email me the code instead" to switch back. Resend reuses the last-used channel; the "Code sent/texted to …" label reflects the channel.
- Version bumped to `2026.7.17` (releaseNotes.ts).

### Verified
- SMS path smoke-tested end-to-end via a throwaway vendor: Twilio accepted + handset delivery confirmed; `TWILIO_FROM_NUMBER` is SMS-capable.
- Coverage: 1,166/1,816 active vendors (64%) have a usable phone on file.

### Follow-ups
- Bump the admin repo `client/lib/portalRegistry.ts` vendor entry to `2026.7.17` (separate repo).
- Localhost dev hits the Supabase edge `vendor-auth-otp-send` (not this Netlify fn), which still ignores `channel`; SMS works in deploy previews/prod. Port to the edge fn later if dev parity is needed.
- Remove the stray Supabase edge fn `vendor-auth-otp-send-sms` deployed during exploration — not used by the frontend.

---

## Session — July 2, 2026 (CD interviewer enrichment outreach + reply→profile pipeline)

Kicked off a data-enrichment campaign to all cognitive-debriefing (CD) providers to capture what the application form never asked: **rate basis, participant-recruitment capability (patients vs general population), focus-group experience, capacity/turnaround.** Built the outreach sender, then the reply-parsing pipeline that turns free-text answers into structured profile data + a recommended next action.

### Recipient scope (built off live data)
40 real individual CD applicants (all pipeline stages, 2 QA-test rows excluded) + 14 CD-offering agencies (2 test + 1 rejected self-test excluded). Live dry-run confirmed **53 to send** (39 individuals + 14 agencies); Veronique Doggen auto-excluded (`do_not_contact` from a prior inbound opt-out).

### Outbound — `cvp-request-vendor-info` (deployed, `verify_jwt=false`)
- Mailgun transport with `trackContext` → logs to `cvp_outbound_messages` (`template_tag='vendor-info-request'`) so replies thread. From **CETHOS Vendor Management &lt;recruiting@vendors.cethos.com&gt;** (verified sending domain), Reply-To **vm@cethos.com** (existing vm triage — no new route). `do_not_contact`-gated, idempotent (skips already-sent), lightly personalized (first name + therapy areas + interview volume); individual + agency variants.
- Modes: `{dryRun}` (default), `{testEmail}` (one sample), `{confirm:"SEND"}` (live batch). Smoke test to a personal address delivered; reply captured in `cvp_inbound_emails` (frontdesk_escalated) — full loop proven.
- Added an optional per-send `from` override to [_shared/mailgun.ts](supabase/functions/_shared/mailgun.ts) (backward-compatible) so the send can use the Vendor Management identity instead of the default `noreply@`.

### Reply → profile pipeline (deployed)
- **Migration** [20260702190000_cvp_cd_capabilities.sql](supabase/migrations/20260702190000_cvp_cd_capabilities.sql): new `cvp_cd_capabilities` (one row per application, merged across replies; typed capability columns + provenance + `needs_review` + `recommended_next_action` + `capability_tags`; staff RLS, service-role insert). Also adds `cvp_inbound_emails.cd_enrichment_processed_at` as the sweep's idempotency marker. Applied via MCP + checked in (same timestamp).
- **`cvp-extract-cd-capabilities`** (deployed, `verify_jwt=false`): sweep worker, **deliberately decoupled** from `cvp-inbound-email` (that function is prod-critical and currently ahead of the repo — a frontdesk_* flow the repo lacks — so we don't redeploy it for this feature). Finds unprocessed replies to `vendor-info-request` outbounds, runs a schema-constrained Opus extraction, merges into `cvp_cd_capabilities` (verified rows untouched), computes a deterministic next-action (`advance_to_cd_pool` / `prioritize_patient_recruiter` / `request_clarification` / `staff_review`) + tags (`patient_recruiter`, `focus_group`, …), and stamps the reply processed. Non-blocking: extraction failure → `staff_review`, never drops the reply.

### Sent + scheduled (2026-07-02)
- **Live batch SENT** — `{confirm:"SEND"}` dispatched **53/53** (0 suppressed, 0 failed); 53 outbound rows logged to `cvp_outbound_messages` (tag `vendor-info-request`, 53 distinct apps) → replies will thread.
- **Cron scheduled** — `cron.job` `cvp-extract-cd-capabilities` at `*/15 * * * *` (job 1857, active), calls the extractor with the cron secret. Replies now get parsed into `cvp_cd_capabilities` automatically.
- **Form-redundancy pass** — checked the live join.cethos.com CD form: it already collects languages (native + additional), the rate figure (labelled "Hourly rate" w/ ambiguous per-interview hint), availability, therapy areas, etc. Trimmed the individual email from 5→4 questions: dropped "interview languages", reframed "rate" → "rate basis"; extractor no longer flags languages as a gap. (v2 of both functions.)

### Not done / follow-ups
- **Admin surfacing** (a "CD Capabilities" panel + Verify button on the recruitment-detail page) lives in the **admin repo** (`cethos_app_figma_design_v1`) — not built here.
- Clarifying follow-ups are **recommended, not auto-sent** (staff-approved via existing `cvp-staff-reply`), by design.
- **First real replies** will validate extraction quality — watch `cvp_cd_capabilities` (esp. `needs_review=true`, `recommended_next_action`).

---

## Session — June 30, 2026 (vendor portal: new "Guides" section — embeddable how-to videos + docs)

Added a first-class **Guides** section to the vendor portal, managed from the admin panel. Guides are mostly **embedded how-to videos** (Guidde / YouTube iframes) and/or uploaded reference documents — title + category + optional description.

### Why a new system (not the existing portal_documents)
The pre-existing "Guides & Manuals" card (Profile page) read file-only `portal_documents` via `vendor-list-documents`. That table can't store an embed URL, and it's a shared CETHOS-portal table (no `cvp_` prefix). Per the user's requirement ("mostly embeds — Guidde/YouTube"), a purpose-built `cvp_guides` was the right home. The old Profile card was **removed** (replaced by the new section).

### Database (migration `20260630_cvp_guides.sql`, applied to prod)
`cvp_guides`: title, category (default 'General'), description, **embed_url** (iframe src), optional file (`file_path`/`file_name`/`file_size`/`mime_type` in new private bucket `cvp-guides`), sort_order, is_published, is_archived, created_by → staff_users, timestamps + updated_at trigger. CHECK `(embed_url IS NOT NULL OR file_path IS NOT NULL)`. RLS: staff-admin manage only (service-role edge fns bypass; vendors never touch the table directly).

### Edge functions (deployed `--no-verify-jwt`)
- **`vendor-list-guides`** (this repo) — vendor_sessions-token auth; returns published, non-archived guides ordered by category → sort_order → title, with a signed URL for any uploaded file. Verified: 401 with no session; returns the seeded guide for a live session.
- **`cvp-manage-guides`** (admin repo) — staff CRUD (`staff_id` validated, mirrors `manage-portal-documents`): multipart create/update (optional file), json list/set_published/archive/delete/file_url. **Normalizes a pasted full `<iframe …src="…">` snippet down to the src URL** (verified with the live Guidde embed → stored the bare playbook URL).

### Frontend
- **Vendor** ([apps/vendor/src/components/guides/GuidesPage.tsx](apps/vendor/src/components/guides/GuidesPage.tsx)) at `/guides` (gated): guides grouped by category; renders a responsive sandboxed `<iframe>` for embeds and a View/Download row for files. New "Guides" sidebar item (icon `LibraryBig`). `vendorGuides.ts` now calls `vendor-list-guides`.
- **Admin** (admin repo `client/pages/admin/AdminGuides.tsx`) at `/admin/guides` (QMS Hub tab next to Documents): list grouped by category + create/edit modal (Title, Category, Description, Embed link or `<iframe>` code, optional file upload, sort order) + publish/unpublish/archive/delete.

### Status / verification
Backend live + verified end-to-end via curl (admin create → vendor read). Both apps typecheck clean. Frontends pending branch-deploy + Chrome-MCP visual verification before merge. One real published test guide seeded ("Manage Purchase Orders & Submit Invoices"). The 2 old vendor-audience `portal_documents` guides are no longer surfaced — to be re-added as `cvp_guides` if still wanted.

---

## Session — June 30, 2026 (vendor side of the CAPA/NC escalation loop)

Built the vendor-portal counterpart to admin PR #1291 (admin repo branch `feat/vendor-capa-escalation`, migration `20260630_qms_vendor_capa_escalations.sql`). Staff escalate a quality/delivery nonconformity to the assigned vendor; the vendor acknowledges and submits a root cause + corrective/preventive action (+ optional evidence). All the backend RPCs already existed on prod (`lmzoyezvsjgsxveoakdr`); this session added the vendor-facing surface.

### Branch note
This worktree was accidentally cut on top of the unmerged PR #283 (ABA routing field) instead of `main`, so it lacked the #284–#288 work (release notes/version gate, PurchaseOrderList, `vendor-raise-invoice`). Rebased onto `origin/main` (ABA commit preserved on its own PR #283 branch + a local backup tag).

### What was added
- **Edge fn `vendor-get-capa-actions`** — Bearer session_token → `vendor_sessions` → `vendor_id`; calls `public.qms_list_vendor_escalations(p_vendor_id)` (returns a jsonb array of open escalations: awaiting_ack/acknowledged/returned).
- **Edge fn `vendor-capa-respond`** — `action=acknowledge` → `qms_vendor_ack_escalation`; `action=submit` (multipart) uploads optional evidence to the private `vendor-capa-evidence` bucket (10 MB cap) then calls `qms_vendor_submit_escalation(...p_evidence_path)`. RPC validation/authorisation messages are passed through to the UI.
- **Edge fn `notify-vendor-capa-reminder`** — cron-secret gated (`requireCronSecret`); reads `public.qms_vendor_escalation_reminders(days)` and emails each vendor (grouped) via Brevo (`sendBrevoRawEmail`). Sibling of the admin `qms-capa-reminder-daily`.
- **Migration `20260630_qms_vendor_escalation_reminder_cron.sql`** — schedules `qms-vendor-escalation-reminder-daily` at 14:30 UTC, calling the reminder fn with the vault `cron_shared_secret`. (The reminder READ RPC already exists in the admin migration.)
- **Frontend** — `api/vendorCapaActions.ts`; `components/quality-actions/QualityActionsList.tsx` (list + per-card acknowledge + response form + evidence upload, mirrors PurchaseOrderList); `/quality-actions` route; "Quality Actions" sidebar entry; dashboard banner when pending escalations exist.
- **Version** — `apps/vendor/src/lib/releaseNotes.ts` bumped to `2026.6.3` (satisfies the require-release-note CI gate).

### Verified
- `apps/vendor` `tsc -b` clean; `vite build` green.

### Not yet done (needs the user's Supabase credentials)
- Deploy the 3 edge functions with `supabase functions deploy <name> --no-verify-jwt --project-ref lmzoyezvsjgsxveoakdr` (MCP/Dashboard deploy would flip verify_jwt→true and break vendor session auth). `notify-vendor-capa-reminder` is cron-only but still deploy `--no-verify-jwt` (it authenticates via `x-cron-secret`, not a JWT).
- Apply `20260630_qms_vendor_escalation_reminder_cron.sql` (`supabase db push`).
- Dev-branch test with a seeded test vendor (bootstrap a minimal schema slice — a full-history replay dies on the missing shared `languages` table, as on the admin side). The admin branch ships `supabase/tests/vendor_capa_escalation.mjs` for the RPC layer.
- Live-verify on vendor.cethos.com.
- **Cross-repo:** bump the `vendor` entry in the admin repo's `client/lib/portalRegistry.ts` to `2026.6.3` when this ships (that file is a hand-maintained mirror, updated at release; admin working tree is shared — branch off `origin/main`).

---

## Session — May 19, 2026 (incident: vendors reporting "I submitted, why am I still getting test emails?")

Many translator-applicants reported receiving V4 "your CETHOS test expires in Xh" reminders after they'd already submitted their test in the TM-Cethos editor.

### Diagnosis
Cross-project query proved the failure mode: **of 29 TM-Cethos test jobs marked `status='submitted'`, only 5 were properly reconciled to the vendor-portal side (`cvp_test_submissions.status IN ('submitted','assessed')`).** The other 24 were stuck — 17 had already expired on the VP side (token TTL was 48h before May 1; submissions landed on TM but VP marked them `expired` before the callback could fire), and 7 were `sent`/`viewed` on VP despite TM confirming submission.

Root cause: the TM-Cethos → vendor-portal callback (`cvp-record-tm-submission`, shipped 2026-05-01) never actually fires from TM-Cethos at submit-time. The endpoint exists; nothing calls it. The `scripts/backfill-tm-submissions.ts` one-shot from 2026-05-01 only covered 4 hardcoded TM jobs — every new submission since then piled up.

Amplifier: a 2026-05-15 mass V3 re-send (~27 invitations between 20:07–21:12 UTC) issued duplicate test invitations to applicants whose VP-side rows had `expired` because of (1). Those applicants saw a *second* V3, then today a V4 reminder cycle on the duplicate row, while their actual translation sat unread on TM. Source of the May 15 mass send is unidentified (combo statuses were `test_sent`, not `pending`, so `cvp-backfill-auto-send-general` shouldn't have picked them up; nothing in `cvp_test_combinations.updated_at` between May 1 and 15 suggests a reset to `pending`).

### What changed
1. **Paused the cron, ran reconciliation, re-enabled.** Unscheduled `cvp-check-test-followups-hourly` (pg_cron jobid 39). Deployed a new edge function [supabase/functions/cvp-reconcile-tm-stuck/index.ts](supabase/functions/cvp-reconcile-tm-stuck/index.ts) that accepts `{items:[{submissionId, submittedContent, submittedAt}]}` and idempotently flips VP rows to `submitted`, updates the combination + application status, and fires `cvp-assess-test`. Pulled the TM segment text via Supabase MCP cross-project query, posted in 5 batches via `net.http_post` with the vault-stored service key. Re-scheduled the cron as jobid 502 (same `17 * * * *` cadence).

2. **Reconciliation results.** 24 newly reconciled rows → all auto-graded by `cvp-assess-test` and now `status='assessed'`. Applicants affected: APP-26-0076, 0080, 0082, 0083, 0084, 0085, 0087, 0089, 0091, 0092, 0094, 0097, 0099, 0101, 0102, 0104, 0107, 0108, 0116, 0117, 0128, plus smoke-test 9900.

3. **Expired 13 duplicate stale rows** created by the May 15 mass re-send. For each combination where one VP submission is now `submitted`/`assessed`, any sibling row in `sent`/`viewed`/`draft_saved` was flipped to `expired` with audit note in `submitted_notes`. This stops the just-re-enabled cron from V4-reminding vendors about tests they've already done.

4. **Defensive patch in [supabase/functions/cvp-check-test-followups/index.ts](supabase/functions/cvp-check-test-followups/index.ts):** added `expireIfSiblingDone(submissionId, combinationId)` helper called before each V4 reminder branch and the V5 expiry branch. If any sibling row on the same combination is already in `submitted`/`assessed`/`approved`/`rejected`, the current row is flipped to `expired` (with audit note) and the reminder is skipped. Deployed via `supabase functions deploy ... --no-verify-jwt`. Smoke-tested with a wrong cron secret → 401 as expected.

### What's still broken (out of scope for this session)
- **TM-Cethos → vendor-portal callback** still doesn't fire reliably from TM-Cethos at submit-time. Every new translator who submits via the TM editor risks getting stuck unless this is fixed on the TM-Cethos side (different repo). The reconciler at `cvp-reconcile-tm-stuck` is left deployed as a manual stop-gap.
- **`scripts/backfill-tm-submissions.ts`** has a hardcoded list of 4 jobs from 2026-05-01 and was never extended. Recommend either deleting it or generalizing it to query "all TM jobs with `status='submitted'` whose VP-side row is `expired`/`sent`/`viewed`/`draft_saved`" and running it as a scheduled job until the TM callback is fixed.
- **May 15 mass re-send source**: still unidentified. `cvp-send-tests` only operates on `status='pending'` combos and those combos were `test_sent` from the May 1 send. Either an ad-hoc SQL ran between May 3 and May 15 to reset statuses, or a code path we haven't found re-issued tests. Worth a forensic dive if it recurs.

### Why this matters
This is the second TM-callback-failure incident this month (the May 1 one prompted writing `cvp-record-tm-submission` + the backfill script). The defensive sibling-state check + the reconciler buy time, but the TM-side fix is the real durable solution.

---

## Session — May 14, 2026 (cvp-get-my-domains — root cause: gateway rejecting new publishable anon key)

After PRs #155 and #156 landed (better error codes + Sentry rawBody capture), the 401 still fired. Sentry's `rawBody` came back as `[Filtered]` (Sentry PII filter caught a JWT-shaped substring), but the function logs showed v25/v26 returning 401. DB query showed the user **was** logged in (test vendor `ss.raminder+dutchtest@gmail.com`, session row valid and recently active). The function should have returned 200 with domain data. It didn't.

Curl with the explicit legacy anon key (JWT) worked. Curl with the new `sb_publishable_*` key returned `sb-error-code: UNAUTHORIZED_INVALID_JWT_FORMAT` + body `{"code":"UNAUTHORIZED_INVALID_JWT_FORMAT","message":"Invalid JWT"}` — that's the actual response the browser was getting. Bundle inspection confirmed Netlify's `VITE_SUPABASE_ANON_KEY` ships `sb_publishable_1m5yceJyp7UB8KLHN3KtEg_D5ks4rOq` (no JWT anywhere in the bundle). PRs #140 / #155 / #156 all worked as designed but were upstream of the actual breakage — the gateway rejected the request before the function code could run.

### What changed
- **Function `cvp-get-my-domains` redeployed as v26 with `verify_jwt: false`** — the function does its own auth (`vendor_sessions.session_token` lookup), so the gateway JWT check was redundant and is now incompatible with the publishable-key envelope. Auth code also now treats `sb_publishable_*` / `sb_secret_*` as gateway envelopes (same as `eyJ...`), so they're ignored if mistakenly presented as Authorization Bearer.
- `apps/vendor/src/components/profile/RequestTest.tsx` — defensive frontend hardening:
  - Auto-logout now triggers on `resp.status === 401` directly, not on parsed body codes. Robust even if a fetch wrapper (Apollo extension, Sentry tracing) mangles the response.
  - JWT-shaped substrings are pre-scrubbed in `rawBody` before sending to Sentry, so the PII filter doesn't redact the entire response. `extra.rawBodyLen` carries the original size for sanity.
- `memory/decisions.md` — captured the verify_jwt vs publishable-key gotcha as an architectural decision so future MCP redeploys (which default `verify_jwt: true`) don't silently re-introduce the bug.

### Known follow-up
Other browser-callable functions still at `verify_jwt: true` will fail the same way the next time a user hits them: `vendor-iso-evidence-complete-item`, `vendor-iso-evidence-explain-item`, `vendor-iso-quiz-get`, `vendor-iso-quiz-submit`, `vendor-iso17100-assess`, `vendor-submit-bug-report`, `vendor-submit-reference-feedback`, `vendor-upload-certification`, `secure-upload-otp-send`, `secure-upload-otp-verify`, `upload-complete`, `upload-start`, `get-customer-files`. Several of these read `session_token` from the Authorization header (incompatible with the envelope pattern) and need both a `verify_jwt: false` redeploy AND a small frontend refactor to move session into the body. Not done in this session — flagged in `memory/decisions.md`.

---

## Session — May 14, 2026 (cvp-get-my-domains — distinguishable 401s + auto-logout on dead session)

The Request Test page in the vendor portal hit a bare `401 (Unauthorized)` from `cvp-get-my-domains`. The function returned the same `{ error: "unauthenticated" }` body for two different conditions (no token presented vs. `vendor_sessions` lookup missed), so the browser console couldn't distinguish them. The deployed function (v24) already had the gateway-friendly dual-auth fix from PR #140 — this session was just about making the failure mode legible.

### What changed
- `supabase/functions/cvp-get-my-domains/index.ts` — split the single 401 branch into three distinct codes:
  - `400 no_token` — no `body.session_token` and the `Authorization` header is the anon JWT (gateway envelope, not a vendor session).
  - `401 session_not_found` — token presented but no row in `vendor_sessions`.
  - `401 session_expired` — row exists but `expires_at <= now()`.
  - The `vendor_sessions` query no longer filters on `expires_at > now()` so we can tell "missing" apart from "expired".
  - Deployed as v25 (verify_jwt remains true).
- `apps/vendor/src/components/profile/RequestTest.tsx` — destructured `logout` from `useVendorAuth()` and updated the fetch error handler: on `session_not_found` / `session_expired`, call `await logout()` so the user is bounced to the login screen instead of seeing `Failed to load: HTTP 401`. Other error codes still surface in the existing `error` state.
- `apps/vendor/src/lib/sentry.ts` — added `reportApiError({ endpoint, status?, code?, error?, extra? })` helper. Severity routes 5xx → `error`, 4xx → `warning`, `session_expired` → `info`, thrown/network/parse errors → `error`. Tags every event with `endpoint`, `status`, and `code` so Sentry can filter and group. `fetch()` doesn't throw on non-2xx and our call sites catch into local state, so without this helper Sentry sees nothing — `browserTracingIntegration` only records fetches as breadcrumbs attached to OTHER events.
- `RequestTest.tsx` — wired `reportApiError` into both endpoints used by this page: `cvp-get-my-domains` (load) and `cvp-request-test` (button). Both branches reported (non-2xx HTTP and outer catch), with a guard to prevent double-reporting when the catch re-receives an error we already sent.

### Verified
- `POST /functions/v1/cvp-get-my-domains` with anon-only `Authorization` + empty body → `400 {"success":false,"error":"no_token"}`.
- Same endpoint with `{ session_token: "00000000-..." }` → `401 {"success":false,"error":"session_not_found"}`.
- Frontend type-check not run (no `node_modules` in worktree); edits are syntactically minimal — adds an awaitable error-branch inside an already-async function and pulls `logout` (already typed `() => Promise<void>` on `VendorAuthState`).

### Follow-up for the user
Reload the Request Test page in the browser. The network panel will now reveal whether your session is `session_not_found` or `session_expired`. Either way, after the next Netlify build the page will auto-bounce you to login rather than dead-end on the toast.

---

## Session — May 11, 2026 (TMS-migration announcement broadcast — queue + 20/hr cron sender)

One-time outreach to past-working vendors announcing the XTRF → Vendor Portal move. Three sequential waves: **Dutch → English**, **Arabic**, **CCJK**. Sender identity is `Vendor Manager <recruiting@vendors.cethos.com>` with reply-to `vm@cethos.com`; legal footer is **Cethos Solutions Inc.** Sends are paced at exactly **20 / hour** via pg_cron. Transport is **Brevo** (Mailgun's current From identity is bound to a different address — Brevo supports per-send sender override, and `_shared/notify-counter.ts` is already shipping Brevo sends to vendors in production).

### What was added
- **Migration** `supabase/migrations/20260511120000_cvp_tms_migration_announcement.sql`
  - New table `cvp_tms_migration_queue` (one row per `(vendor_id, wave)`, unique).
  - Statuses: `pending → claimed → sent` (or `failed` after 3 attempts, or `suppressed`).
  - `provider_message_id` column stores the Brevo `messageId` so we can reconcile deliveries against Brevo's logs.
  - RLS: staff SELECT only; INSERT/UPDATE via service role (edge functions).
  - pg_cron job `cvp-tms-migration-send` on `*/3 * * * *` (= 20 ticks/hour).
- **Shared helper** `supabase/functions/_shared/brevo.ts`
  - Extended `sendBrevoRawEmail()` with `replyTo`, `tags`, `textContent` options.
  - Return type widened from `boolean` to `{ sent, messageId?, reason? }` so callers can persist the provider id. Safe — `sendBrevoRawEmail` had no existing callers.
- **Edge function** `supabase/functions/cvp-tms-migration-enqueue/index.ts`
  - Admin POST. Body: `{ wave: "dutch_to_english" | "arabic" | "ccjk", dry_run?: boolean }`.
  - Filters `vendors` to past-working (`total_projects > 0 OR last_project_date IS NOT NULL`, `email` non-null) intersected with `vendor_language_pairs` matching the wave (ILIKE prefixes — handles `"Chinese (Simplified)"`, `"Mandarin"`, etc.).
  - Idempotent via the `(vendor_id, wave)` unique index — re-running the same wave is a no-op.
- **Edge function** `supabase/functions/cvp-tms-migration-send/index.ts`
  - Cron worker. Claims the oldest `pending` row (or one with a stale claim > 5 min), sends via Brevo with `sender: { recruiting@vendors.cethos.com, "Vendor Manager" }` and `replyTo: vm@cethos.com`, marks `sent` with the returned Brevo messageId. Failed sends revert to `pending` and retry up to 3× before `failed`.
  - 1 send per invocation × every 3 min = **20 / hour** as requested.

### How to trigger a wave
1. Confirm `BREVO_API_KEY` is set in Supabase Edge Function secrets and `recruiting@vendors.cethos.com` is a verified sender in the Brevo account (Brevo → Senders & IP → Senders → Add a sender). The reply-to `vm@cethos.com` does NOT need to be verified in Brevo — only the From address does.
2. Dry-run first: `POST /functions/v1/cvp-tms-migration-enqueue` with `{ "wave": "dutch_to_english", "dry_run": true }` — returns match count + sample of 5.
3. Real run: same call with `dry_run` omitted/false. The cron starts draining at 20/hr.
4. Monitor: `SELECT send_status, count(*) FROM cvp_tms_migration_queue GROUP BY 1;` and tail `cvp-tms-migration-send` function logs.
5. Wait until Wave 1 is fully `sent` before enqueuing Wave 2 (Arabic), then Wave 3 (CCJK).

### Notes / follow-ups
- Founder voice was downgraded to "Vendor Manager" per session decision; the original founder-signed draft is still in `~/.claude/plans/write-an-email-for-iterative-snowflake.md` if we want it back.
- No do-not-contact gate is applied — `cvp_applications.do_not_contact` is keyed to recruitment-pipeline emails, not the vendor pool. If we want a vendor-level opt-out, add a `vendors.do_not_contact` boolean and gate in the dispatcher before the Mailgun call.
- CCJK pool may have language pairs stored as `"Mandarin"` rather than `"Chinese"` — the ILIKE list includes both. If we discover other variants in prod (e.g. `"Cantonese"`), extend `waveFilter()` in the enqueue function.

---

## Session — May 11, 2026 (Revert PR #65 + backfill QMS Phase 1 migrations into repo)

Cleanup pass. PR #65 (merged earlier today) added three QMS migration files + an edge function + a seeder + docs that **conflicted with the QMS Phase 1 layer already live in production**. The conflict was discovered while attempting to apply PR #65's migrations: the `qms` schema already existed (10 migrations dated 2026-04-28 to 2026-04-30), the eligibility gate was actively running in `warn` mode (142 events), the audit log carried a sha256 hash chain on top of REVOKE + trigger, and key column names differed (`withdrawn_reason` vs `withdrawal_reason`, `proficiency` vs `proficiency_level`, `revoked_reason` vs `revoke_reason`, `employer_or_client` vs `employer_client`). The prod schema is more sophisticated than the briefing in `Documents/claude-code-prompt-cethos-qms-phase-1.md` describes — adds `qms.config`, `qms.policy_versions`, `qms.language_code_aliases`, `qms.service_iso_requirements`, `qms.assignment_eligibility_events`.

### What was wrong
- The audit-readiness Documents (dated 2026-05-11) were written without awareness that Phase 1 had shipped 2 weeks earlier.
- PR #65 acted on those Documents and produced a regressed Phase 1 design.
- The repo's `supabase/migrations/` did not contain the 10 prod-applied migrations — anyone running `supabase db push` from a fresh checkout would have been blind to half the schema.

### What this session did
- Reverted [PR #65](https://github.com/ssraminder/cethosvendorportal/pull/65) via git revert of merge commit `c4bd252` on a new branch.
- Pulled all 10 `qms_phase1_*` migrations from prod into the repo with their original timestamps:
  - `20260428152239` 01 schema_enums_reference
  - `20260428152332` 02 core_qualification_tables
  - `20260428152447` 03 audit_log_and_performance
  - `20260428152512` 04 language_aliases_and_cvp_bridge
  - `20260428152605` 05 auditor_views
  - `20260428152704` 06 rls_and_grants
  - `20260428152902` 07 fix_digest_search_path
  - `20260428153839` 08 fix_function_search_paths
  - `20260430183506` 09 assignment_gating_infrastructure
  - `20260430183709` 10 public_rpc_wrapper
- Added [docs/qms/README.md](qms/README.md) — developer reference for the actually-deployed QMS layer (migrations index, role model, gating modes, audit-log tamper-resistance verification, sample auditor queries, repo/prod alignment note, stale-Documents flag, gaps deferred to Phase 2+).
- Files migration files are no-ops on `supabase db push` (matching version strings already present in `supabase_migrations.schema_migrations`).

### Decisions resolved
- The QMS schema lives in `qms.*` not `cvp_*` — confirmed by prod reality, captured in [memory/decisions.md](../memory/decisions.md).
- The Phase 1 design in `Documents/claude-code-prompt-cethos-qms-phase-1.md` is **superseded** by what's actually in prod — flagged in `docs/qms/README.md`.

### Pre-audit followups (separate work, not in this PR)
- Qualified COA pool seeding — Fayza Week 1 deliverable, Amrita evidence collection Weeks 2-5. Prior `scripts/seed-coa-pool.ts` was reverted because it referenced wrong column names; a new seeder needs to be written against the actual schema (proficiency / withdrawn_reason / revoked_reason / employer_or_client / re_qualification_due timestamptz / audit log id bigint).
- Auditor JWT provisioning — create auth account, insert `qms.role_assignments` row with `qms_role='qms_auditor'` and `expires_at = '2026-07-07'`.
- Flip `qms.config.assignment_gating_mode` from `"warn"` to `"block"` once the qualified COA pool is loaded and the auditor session is approaching — currently 142 warn-mode events recorded with 0 blocks.

---

## Session — April 24, 2026 (Phase E: References system end-to-end)

Completes the references-system phase scheduled earlier today. Two-step flow: staff requests, applicant fills contacts, references fill questionnaire, Opus analyses each response, staff reviews in admin.

### Schema (migration `20260424240000`)
- **NEW** `cvp_application_reference_requests` — top-level request, holds the applicant-facing `request_token` (14-day expiry).
- **NEW** `cvp_application_references` — one row per individual reference, holds the referee-facing `feedback_token` (21-day expiry), the response, and the AI analysis JSON.
- service_role full access; authenticated SELECT for admin reads.

### Backend edge functions
- **NEW** `cvp-request-references` — staff side. dryRun previews V18 with optional Opus draft of the body; real send creates the request row + fires V18 to applicant.
- **NEW** `cvp-submit-reference-contacts` — applicant side. validateOnly returns context; submit accepts 1–3 contacts, creates per-reference rows + tokens, fires V19 to each.
- **NEW** `cvp-submit-reference-feedback` — referee side. validateOnly previews context; submit persists the response + fires V20 ack + runs Opus analysis (sentiment/strength_score/themes/red_flags/summary/verifies_relationship). Decline path supported. AI failures captured in `ai_analysis_error`, response itself still saved.

### Email templates V18–V21 added to `_shared/email-templates.ts`
- V18 — applicant: "Please share your references" (with optional staff/AI message)
- V19 — reference: "[Applicant] listed you as a reference" with feedback link
- V20 — reference: thank-you ack after submission
- V21 — applicant: heads-up that a reference came in (suppressed by default per CLAUDE.md)

### Public pages (recruitment app)
- **NEW** `/references/:token` (`ReferencesEntry.tsx`) — applicant adds 1–3 contacts. Validates token, dedupes against existing submissions, friendly error states for expired/invalid tokens.
- **NEW** `/reference-feedback/:token` (`ReferenceFeedback.tsx`) — referee answers. Free-text + 1–5 rating + decline path with optional reason. 30-char minimum on the free-text response.

### Admin UI
- **NEW** References section on RecruitmentDetail (between Conversation and Timeline). Lists all requests + references for the application. Each received reference shows the AI analysis (sentiment / strength / themes / red flags / 1–2 sentence summary) with the full free-text expandable on click. "Request references" button opens a modal that mirrors the staff-reply flow: AI-draft instructions textarea → Opus draft button → editable subject + body → HTML preview → Send.

### Phase E status: SHIPPED end-to-end
Backend + 4 templates + 3 edge functions + 2 public pages + admin section all live.

### Notes
- V21 (heads-up to applicant when a reference comes in) is implemented in templates but not currently fired — staff can opt-in later via a flag on the request row.
- Supabase function-deploy intermittently 500'd on `https://deno.land/std@0.208.0/http/server.ts` import — retried 2-3× per function and all succeeded.

---

## Session — April 24, 2026 (T3 + T4 + admin RLS + Revoke)

Closing out the test-per-domain rework. T3 ships vendor self-service Request Test, T4 fills out the remaining 15 domains via AI, admin VendorDomainsTab gains a Revoke action.

### T3 — Vendor self-serve Request Test
- **NEW** `cvp-request-test` edge function. Validates the vendor session, enforces 5 guardrails: (G1) translator must already be approved on the same lang pair, (G2) only one pending/in_review request at a time, (G3) cooldown_until on rejected rows blocks retry, (G4) certified_official is staff-only, (G5) library must have an active test for (pair, domain). On success: creates a pending `cvp_test_combinations` row + `cvp_translator_domains` row (status=pending, source=self_request), then internally calls `cvp-send-tests` to fire the V3 invitation.
- **NEW** `cvp-get-my-domains` edge function. Read-only helper for the Request-Test page — validates vendor session, returns the translator's domain matrix + language records.
- **NEW** `apps/vendor/src/components/profile/RequestTest.tsx`. Per approved lang pair, renders all testable domains as tiles. Tiles show approved / in-progress / cooldown / rejected state. "Request" button only on actionable cells. "You have a pending test" guard banner if any open request exists.
- Vendor sidebar gains a "Request test" entry between Payment and Jobs.
- V22 deferred — the existing V3 test invitation is reused (content is identical: applicant clicks a token link in their email).

### Admin VendorDomainsTab — Revoke action + RLS
- Migration `20260424220000_cvp_translator_domains_admin_rls.sql` — adds SELECT/INSERT/UPDATE policies for `authenticated` (admin staff) on `cvp_translator_domains`. Service-role-only original policy stays. Without these, the T1 tab's reads were silently returning empty under the anon/auth admin client.
- VendorDomainsTab now has a "Revoke" button per approved (and skip_manual_review) row. Direct `UPDATE` via supabase-js with the staff's auth token; no edge function needed.

### T4 — AI-generated seeds for the remaining 15 domains
Plan was to extend `cvp-seed-library-refs` so it can synthesise BOTH the source_text and the reference_translation when the migration only seeds metadata. Done.
- `cvp-seed-library-refs` extended with a `SOURCE_SYSTEM_PROMPT`. If `source_text IS NULL`, Stage 1 generates it in the source language (with domain + difficulty + title hint), persists immediately, then Stage 2 generates the reference translation. AI-fallback rule preserved per stage.
- Migration `20260424230000_cvp_remaining_domain_seeds.sql` — 30 rows = 15 domains × 1 difficulty (intermediate) × 2 forward pairs (EN→FR, EN→FA), source_text NULL, instructions + MQM rubrics tuned per domain. Beginner + advanced deferred.
- All 30 rows generated successfully via Opus (parallel fire, one per row, 150s timeout each). Total: 60 Opus calls.

### Library state after T4
**20 of 22 domains have ≥1 active library test** (skipped: certified_official no test by design; other not a real domain). Total active rows ≈ 56 (life_sciences 6, general 6, medical 7 incl. existing seed, legal 6, immigration 8 incl. existing seeds, plus 30 from T4 = 60 — minus a few placeholders, ~56 net).

| Domain | Active rows |
|---|---|
| general, medical, legal, immigration, life_sciences | 6 each (3 difficulties × 2 pairs from T0/T2) |
| pharmaceutical, financial, insurance, technical, it_software, automotive_engineering, energy, marketing_advertising, literary_publishing, academic_scientific, government_public, business_corporate, gaming_entertainment, media_journalism, tourism_hospitality | 2 each (intermediate × 2 pairs from T4) |

### Migration history drift fixed twice this session
Two phantom remote migration entries from failed pushes blocked subsequent pushes; both repaired via `supabase migration repair --status reverted`.

### Deferred
- Reverse-direction pairs (FR→EN, FA→EN) — `cvp-seed-library-refs` already supports source_text generation, so this is now a one-migration job.
- Beginner + advanced for the 15 T4 domains.
- Staff QA on AI-drafted content — remove `[AI-DRAFT]` prefix.
- Add Manual Approval action on VendorDomainsTab (Revoke ships now; Add deferred).

---

## Session — April 24, 2026 (T2: priority domain library seeds)

Part of the test-per-domain rework. T0 shipped Life Sciences (6 rows); T2 adds the next-priority domains so every applicant has library content that matches their picks.

### Seeds added (migration `20260424210000_cvp_priority_domain_seeds.sql`)
- **24 library rows** — 4 domains × 3 difficulties × 2 forward lang pairs (EN→FR, EN→FA):
  - **general** — personal letter (beginner), internal HR announcement (intermediate), op-ed on urban transit (advanced)
  - **medical** — medication instructions (beginner), hospital discharge summary (intermediate), cardiology consultation report (advanced)
  - **legal** — residential lease clause (beginner), Terms of Service excerpt (intermediate), arbitration motion brief (advanced)
  - **immigration** — personal statement letter (beginner), affidavit of support (intermediate), RFE response excerpt (advanced)
- Each source text hand-written (200–450 words), synthetic (no copyright concerns). Domain-weighted MQM rubrics tuned per row.
- All 24 Opus-drafted references generated via `cvp-seed-library-refs` (fired in parallel, one per row to fit within function timeout). Rows land `is_active=true` with `[AI-DRAFT]` title prefix until staff QA.

### Ops note — migration drift resolved
- Three phantom remote migration rows (20260424221225 / 22:24:00 / 22:53:55) from an earlier failed push attempt were blocking `supabase db push`. Repaired via `supabase migration repair --status reverted` then re-pushed cleanly. No actual drift in schema.

### Library totals after T2
| Domain | Rows | Lang Pairs | Difficulties |
|---|---|---|---|
| life_sciences | 6 | EN→FR, EN→FA | beg/int/adv |
| general | 6 | EN→FR, EN→FA | beg/int/adv |
| medical | 6 | EN→FR, EN→FA | beg/int/adv |
| legal | 6 | EN→FR, EN→FA | beg/int/adv |
| immigration | 6 | EN→FR, EN→FA | beg/int/adv |

### Deferred
- Reverse-direction pairs (FR→EN, FA→EN) — needs `cvp-seed-library-refs` extended to also synthesise source_text.
- T3: Vendor portal Request Test flow.
- Staff QA pass on AI-drafted refs — remove `[AI-DRAFT]` prefix once reviewed.
- Admin VendorDomainsTab write actions (Add manual / Revoke) — deferred from T1.

---

## Session — April 24, 2026 (T1: approval writes to cvp_translator_domains + VendorDomainsTab)

T1 of the test-per-domain rework. Picks up where T0 left off.

### Backend
- `cvp-approve-application`:
  - Combo select now includes `status` + `test_submission_id` so approval can distinguish skip_manual_review (certified) combos from tested combos.
  - V11 email's approved-combinations list rewritten: was `${service_type} — ${domain}` (service_type is now always NULL, printed a leading em-dash); now `${domainLabel} — ${src} → ${tgt}` with 22-entry DOMAIN_LABELS map + live language-name resolution.
  - **New write**: upserts one `cvp_translator_domains` row per approved combination after vendor + translator creation. `approval_source = 'staff_manual'` for skip_manual_review combos (certified), `'application'` for everything else. `last_submission_id` + `test_combination_id` wired for audit. Upsert on the 4-col UNIQUE handles the re-approval / revoke edge case cleanly. Non-fatal if the insert fails — jsonb snapshot + V11 email still go out.

### Admin UI (portal)
- **NEW** `VendorDomainsTab.tsx` — read-only matrix grouped by lang pair. Shows domain, status (approved / pending / in_review / rejected / revoked / skip_manual_review with icons + colour), approval_source (via application / via vendor request / staff manual), and approved/rejected timestamps. Cooldowns surface when a rejected row has `cooldown_until > now()`.
- `AdminVendorDetail.tsx` — wired `Domains` tab between `Languages` and `Rates` in the tab bar.
- `SendTestsControls` in `RecruitmentDetail.tsx` — new informational card (sky/blue) in both compose + preview steps listing certified combinations, explaining they'll auto-approve when staff runs the main Approve action (no separate button; avoids the partial-approval semantics that would require reworking cvp-approve-application). Also relaxed the early-return guard so the control renders when only certified combos exist (was hidden otherwise).

### Deferred to T2+
- Admin "Add manual approval" + "Revoke" actions on VendorDomainsTab (currently read-only).
- Medical / General / Legal / Immigration library seeds via `cvp-seed-library-refs`.
- Reverse-direction pairs (FR→EN, FA→EN) — needs seed function extension for source_text generation.
- T3: Vendor portal Request Test flow.
- Eventually: migrate `vendor-get-profile` + drop legacy `cvp_translators.approved_combinations` jsonb.

---

## Session — April 24, 2026 (T0: test-per-domain rework + Life Sciences seeds)

Rework of how translator tests are assigned. Shifts the unit of work from (lang_pair × service_type) to (lang_pair × domain). Fixes a latent bug where `cvp-submit-application` stamped every combination with `domainsOffered[0]` regardless of the actual domain mix. Adds a mandatory General baseline test for every translator. Certified translation becomes a skip-test flow. Seeds real Life Sciences content with AI-drafted reference translations.

### Migrations applied (on `lmzoyezvsjgsxveoakdr`)
- `20260424200000_cvp_test_combinations_domain_unit.sql` — backfill-collapses duplicate combinations into one per (app × pair × domain) using a status-rank ROW_NUMBER, NULLs out `service_type` on survivors, flips `certified_official` combos to `status='skip_manual_review'`, swaps the 5-col UNIQUE for a 4-col UNIQUE, adds `is_baseline_general` + the `skip_manual_review` status value.
- `20260424200100_cvp_translator_domains.sql` — new durable per (translator × pair × domain) approval table with `status`, `approval_source`, `cooldown_until`, RLS service_role-only, updated_at trigger, 3 indexes.
- `20260424200200_cvp_life_sciences_seeds.sql` — 6 library rows (3 difficulties × 2 forward pairs: EN→FR, EN→FA), real English source texts (Patient Info Leaflet / Informed Consent Form / Study Protocol eligibility), domain-weighted MQM rubrics, also adds `cvp_test_library.ai_generation_error` column.

### Edge functions deployed
- `cvp-seed-library-refs` (new) — reads rows WHERE `reference_translation IS NULL AND is_active=false`, calls Opus (MODEL_QUALITY) to produce domain-appropriate references, writes them back + flips `is_active=true`. Idempotent, per-row. On failure writes `ai_generation_error` and leaves inactive (AI-fallback rule).
- `cvp-send-tests` — tiny patch: if `combo.service_type IS NULL` (new domain-unit combos), skip the service_type filter when querying the library; otherwise keep the strict match for any residual legacy rows.
- `cvp-submit-application` — rewrote combination generation (lines 235–270). Drops the per-service-type loop. Emits one row per (language_pair × domain) for every applicant-selected domain, plus a forced General row per pair. Certified rows land with `status='skip_manual_review'`.

### Seeds generated
- All 6 Life Sciences rows populated with Opus-drafted reference translations (FR + FA). Title prefix `[AI-DRAFT]` stays until staff remove it post-QA. Active and available to `cvp-send-tests`.

### Smoke-test dummy refreshed
- `scripts/smoke-seed-dummy-application.sql` rewritten for the new shape. APP-26-9900 now has 4 combinations: immigration (pending, matches existing library seed), life_sciences (pending, matches new seed), general (pending baseline), certified_official (skip_manual_review).

### Verification
- Duplicate check: `SELECT ... GROUP BY (app, pair, domain) HAVING COUNT(*)>1` → 0 rows.
- Certified status check: 0 rows remain in pending/sent/etc.
- `service_type IS NOT NULL` count: 0 rows.
- `cvp_translator_domains` table exists.
- 6 Life Sciences library rows all `is_active=true` with reference_translation set.

### Deferred (future phases)
- T1 (next session): `cvp-approve-application` writes to `cvp_translator_domains`; new `VendorDomainsTab.tsx`; admin UI certified-skip card.
- T2: Medical + General + Legal + Immigration seeds via the same pipeline; reverse-direction pairs (FR→EN, FA→EN) via an extended seed-refs that also synthesises source_text.
- T3: Vendor self-service Request Test page + `cvp-request-test` edge function.
- Dropping `cvp_translators.approved_combinations` jsonb — kept writing for backward compat; deprecation tracked for after `vendor-get-profile` migrates.

---

## Session — April 23, 2026 (Phase C.2: staff reply compose + sidebar badge + digest inbound stats)

### Backend
- `_shared/mailgun.ts`: added `inReplyTo` + `references` options so outbound staff replies thread with the applicant's reply in their mail client. Angle brackets normalised defensively.
- **NEW** `cvp-staff-reply` edge function: staff reply to an inbound email with proper threading headers. Two-step flow — `dryRun:true` returns AI draft (Opus via `MODEL_QUALITY`) + rendered HTML preview; real send posts via Mailgun, writes to `cvp_outbound_messages` (threaded back to original outbound when known), stamps `cvp_inbound_emails.acknowledged_at/by`. Accepts `useAIDraft`, `aiInstructions`, `editedSubject`, `editedBody`.
- `cvp-daily-recruitment-status`: new "📨 inbound" line in the Needs-attention section — replies in last 24h, unacknowledged count, how many are threaded to an application — plus a by-intent breakdown table. Unacked count also surfaces in the email subject.

### Admin UI (portal repo)
- `RecruitmentDetail.tsx`: added Reply button to every inbound conversation row (emerald, Mail icon). Opens the new `StaffReplyModal` — textarea for staff guidance to the AI, "Draft with AI (Opus)" button, editable subject + body, HTML preview iframe, Send. Reuses the existing `callEdgeFunction` + `session.staffId` pattern.
- `AdminLayout.tsx`: unacknowledged-inbound-count badge on the Recruitment sidebar item (amber). Poll every 60s + refresh on route change so staff see new replies without a full reload.
- **NEW** `cvp-get-application-summary` edge function (utility): returns application row + latest prescreen + flag feedback + decision history in a single call for future audit UI. Not yet consumed by the UI.

### Status
Phase C.2 complete end-to-end; Phase E (references system) is next.

---

## Session — April 22, 2026 (Go-Live push: form restructure + approval/rejection plumbing)

### Form / applicant-facing work
- Restyled recruitment app to match the main CETHOS website: Plus Jakarta Sans, cethos-navy/cethos-teal tokens, remote-hosted SVG logo, #F8FAFC canvas
- Replaced hardcoded `SERVICE_OPTIONS` with a live fetch from the portal's `services` table (48 vendor-facing services minus Rush/Urgent Handling)
- Rates moved from a vague applicant-wide field to per-language-pair × service capture with unit pickers constrained to each service's `default_calculation_units`; translation rates are required, everything else optional
- Applicant-wide Domains multi-select (22 options) via a searchable dropdown — replaces per-pair pills
- Applicant-wide Currency selector (14 currencies) drives all rate inputs
- Removed the dedicated "Rate expectation" section (translator and cog paths) — vague rates are unprofessional in this industry
- Removed the Work Samples upload section; Resume / CV remains and now actually uploads to the new `cvp-applicant-cvs` Supabase Storage bucket; path persisted as `cvp_applications.cv_storage_path`
- Cog debriefing "Native language" single-select → `RankedMultiSelect` (searchable, max 3, ranked 1st/2nd/3rd with up/down reorder). Persists to new `cog_native_languages UUID[]` column
- "Additional fluent languages" pills → existing `MultiSelect` dropdown with search
- Source/Target language pickers → `SearchableSelect` for smooth filtering across 130+ languages
- Mobile fix on Certifications row (stacks vertically, full-width inputs, floating remove button)
- Rate-required error no longer fires eagerly — only after field blur or form submit attempt
- Brevo templates V1–V17 uploaded (template IDs 21–37 wired into `_shared/brevo.ts`); Mustache `{{#var}}` sections rewritten to Brevo-compatible output; all 17 templates active
- New Privacy Policy page at `/privacy` with PIPEDA/GDPR/CCPA sections + sub-processor list; consent checkbox now links to it

### Backend work
- Migration: `cvp_applications.domains_offered TEXT[]`, `rate_currency TEXT`, `rate_card JSONB`, `cog_native_languages UUID[]`, `cv_storage_path TEXT`
- Migration: extended domain CHECK constraint to 22 values on both `cvp_test_combinations` and `cvp_test_library`; dropped `service_type` CHECK (codes now owned by the `services` table)
- Renamed `services.mtpe` label to "Neural Translation Post-Editing" (code `mtpe` unchanged)
- Added "Certified Translation" to the services-offered flow
- `cvp-submit-application` (v20): accepts new payload shape, generates test combinations per (pair × service), seeds with applicant's primary domain, persists CV path, sends V1
- `cvp-approve-application` (v1): creates `vendors` + `cvp_translators`, issues `vendor_auth.password_setup_token` with 72hr expiry, sends V11
- `cvp-send-queued-rejections` (v1): sweeps queued rejections past 48hr window, sends V12 — wired to pg_cron (hourly @:07)
- `cvp-request-info` (v1): stores request details, sends V17
- `cvp-check-test-followups`: now triggered by pg_cron hourly (@:17)
- Supabase Storage bucket `cvp-applicant-cvs` (private, 10MB, PDF/DOC/DOCX) with anon-insert + service-role-read policies
- `vendor_auth` schema: `password_hash` + `password_set_at` nullable; added `password_setup_token UUID UNIQUE`, `password_setup_expires_at TIMESTAMPTZ`
- Seeded 2 placeholder tests in `cvp_test_library` (is_active=false) for FA→EN Immigration and EN→ES Medical

### Admin-side (portal repo: cethos_app_figma_design_v1)
- `RecruitmentDetail.tsx` staff decision handler rewritten:
  - Approve → POST `cvp-approve-application` (creates vendor, sends V11)
  - Reject → queue rejection, cron delivers V12
  - Info Requested → prompt for details, POST `cvp-request-info` (sends V17)
  - Waitlist → status update

### Files Created
- `apps/recruitment/src/components/MultiSelect.tsx`
- `apps/recruitment/src/components/SearchableSelect.tsx`
- `apps/recruitment/src/components/RankedMultiSelect.tsx`
- `apps/recruitment/src/hooks/useServices.ts`
- `apps/recruitment/src/lib/domains.ts`
- `apps/recruitment/src/lib/currencies.ts`
- `apps/recruitment/src/pages/PrivacyPolicy.tsx`
- `supabase/email-templates/*.html` + `*.txt` (17 templates + manifest)
- `supabase/functions/cvp-approve-application/index.ts`
- `supabase/functions/cvp-send-queued-rejections/index.ts`
- `supabase/functions/cvp-request-info/index.ts`
- `scripts/bootstrap-brevo-templates.mjs`, `scripts/fix-brevo-mustache.mjs`, `scripts/upload-brevo-templates.sh`
- `docs/CVP-EMAIL-TEMPLATES-DESIGN-PROMPT.md`
- `docs/CVP-GO-LIVE-CHECKLIST.md`
- `.gitignore`

### Deferred to next session
- 5-role expansion (Interpreter, Transcriber, Clinician Reviewer forms + schemas + CHECK constraint extension)
- Twilio SMS swap (vendor portal login only)
- Per-combination approval UI
- Negotiate (V9/V10) staff UI
- Vendor portal `setup-password` page (currently V11 link goes nowhere)

---

## Session — March 24, 2026 (Login SMS switched to ClickSend)

### Completed
- Switched login OTP SMS channel from Brevo to ClickSend in `vendor-auth-otp-send` edge function
- Brevo API key check now scoped to email channel only (no longer blocks SMS requests)
- ClickSend credentials (`CLICKSEND_USERNAME`, `CLICKSEND_API_KEY`) used for SMS, matching `vendor-verify-phone` implementation
- Deployed updated `vendor-auth-otp-send` edge function (v10)

### Files Modified
- `supabase/functions/vendor-auth-otp-send/index.ts` — replaced Brevo transactional SMS with ClickSend REST API

**Note (2026-04-22):** ClickSend has since been superseded — Twilio is now the canonical SMS provider for CVP. See entry further up.

---

## Session — March 25, 2026 (Auto-Accept Tab Switch + T&C service_id Fix)

### Completed
- **Fix 1 — Auto-Accept Tab Switch (V4):** NegotiateModal now passes `autoAssigned` flag through `onSuccess` callback. JobBoard's `handleActionSuccess` detects it and calls `setTab("active")` + `fetchTab("active")` so vendor sees their new assignment immediately. Also threaded through JobDetailModal's `onAction` prop.
- **Fix 2 — T&C service_id (V5):** `checkTermsForOffer()` now accepts and forwards `service_id` to the `get_terms` request. TermsModal accepts `serviceId` prop and includes it in the `accept_terms` request. Both JobBoard and JobDetailModal pass `step.service_id` through the terms flow.

### Files Changed
- `apps/vendor/src/components/jobs/NegotiateModal.tsx` — `onSuccess` callback now includes optional `autoAssigned` boolean
- `apps/vendor/src/components/jobs/JobBoard.tsx` — `handleActionSuccess` supports `switchToActive`, termsModal state includes `serviceId`, passes `service_id` to `checkTermsForOffer` and TermsModal
- `apps/vendor/src/components/jobs/JobDetailModal.tsx` — `onAction` prop updated to pass message+switchToActive, termsModal state includes `serviceId`, passes `service_id` through terms flow
- `apps/vendor/src/components/jobs/TermsModal.tsx` — `checkTermsForOffer` accepts `serviceId` param, TermsModal accepts `serviceId` prop, both `get_terms` and `accept_terms` include `service_id`
- `docs/CVP-PROGRESS-LOG.md` — This entry

---

## Session — March 25, 2026 (Vendor Portal Pending Features Audit)

### Completed
- **Investigative audit** of 5 vendor portal features (V1–V5): Negotiate button + modal, conditional negotiate + auto-accept, modal fix (units/picker), auto-assign response handling, T&C gate modal.
- **V1 Negotiate Button + Modal:** ✅ Fully implemented — button on cards + detail modal, NegotiateModal with counter rate/total/deadline/note, calls vendor-counter-offer API.
- **V2 Conditional + Auto-Accept:** ✅ Fully implemented — button gated by negotiation_allowed, disabled when counter_status=proposed, distinct messages for auto-accept vs queued.
- **V3 Modal Fix (units/picker):** ✅ Fully implemented — original offer summary box, rate unit inherited, date+time picker with 30-min increments, deadline pre-filled.
- **V4 Auto-Assign Handling:** ⚠️ Partial — toast + refetch work, but tab does NOT auto-switch to "active" after auto-accept. Vendor must manually navigate.
- **V5 T&C Gate Modal:** ⚠️ Partial — gates both Accept and Negotiate flows, distinguishes immediate/conditional, but service_id not passed in get_terms call. Both vendor-counter-offer and vendor-accept-terms edge functions not yet deployed.

### Gaps Identified
- V4: `handleActionSuccess` in JobBoard.tsx needs to detect auto-accept and call `setTab("active")` (small fix)
- V5: `checkTermsForOffer` in TermsModal.tsx needs `service_id` parameter (small fix)
- V5: `vendor-accept-terms` edge function needs to be built (medium complexity)
- V5: `vendor-counter-offer` edge function needs to be built (medium complexity)

### Files Reviewed (no code changes)
- `apps/vendor/src/components/jobs/JobBoard.tsx`
- `apps/vendor/src/components/jobs/JobDetailModal.tsx`
- `apps/vendor/src/components/jobs/NegotiateModal.tsx`
- `apps/vendor/src/components/jobs/TermsModal.tsx`
- `apps/vendor/src/components/jobs/JobActionModals.tsx`
- `apps/vendor/src/api/vendorJobs.ts`
- `docs/CVP-PROGRESS-LOG.md` — This entry

---

## Session — March 25, 2026 (Terms & Conditions Gate)

### Completed
- **TermsModal component:** Created `TermsModal.tsx` with scrollable T&C content, version display, action-specific checkbox text (immediate for Accept, conditional for Negotiate), conditional notice banner, and `accept_terms` API call.
- **checkTermsForOffer helper:** Exported helper that calls `vendor-accept-terms` with `get_terms` action; returns early (no modal) if no terms configured or already accepted for this offer+version.
- **JobBoard integration:** Accept and Negotiate buttons on job cards now call `checkTermsAndProceed()` before opening their respective modals. If T&C required, TermsModal opens first; after acceptance the original action proceeds.
- **JobDetailModal integration:** Same terms gate applied to Accept and Negotiate buttons in the detail modal footer.
- **Graceful fallback:** On terms-check failure (network error, API error), vendor proceeds without blocking — terms check is non-blocking.

### Files Changed
- `apps/vendor/src/components/jobs/TermsModal.tsx` — New component + `checkTermsForOffer` helper
- `apps/vendor/src/components/jobs/JobBoard.tsx` — Import TermsModal, add terms state + `checkTermsAndProceed`, gate Accept/Negotiate buttons, render TermsModal
- `apps/vendor/src/components/jobs/JobDetailModal.tsx` — Import TermsModal, add terms state + `checkTermsAndProceed`, gate Accept/Negotiate buttons, render TermsModal
- `docs/CVP-PROGRESS-LOG.md` — This entry

---

## Session — March 25, 2026 (Counter-Offer Auto-Assign Handling)

### Completed
- **Auto-assign toast:** Updated NegotiateModal success handling for backend v3 counter-offer response. When `auto_accepted && auto_assigned` is true, shows "You are now assigned to this job" instead of the old "You can now accept the revised offer" message. Job moves to Active tab on refetch.
- **Edge case fallback:** Added separate branch for `auto_accepted` without `auto_assigned` (shows generic acceptance message).

### Files Changed
- `apps/vendor/src/components/jobs/NegotiateModal.tsx` — Updated success toast logic to handle auto-assigned counter-offers

---

## Session — March 25, 2026 (Fix Negotiate Modal)

### Completed
- **Auto-calculated total:** Removed editable Rate Unit dropdown and Proposed Total input. Units are now derived from the original offer (total / rate). Total auto-calculates as proposed rate × units (read-only display).
- **Current Offer summary box:** Added a prominent gray box at the top of the modal showing the original rate × units = total and deadline.
- **Deadline time picker:** Replaced date-only input with date + time picker. Time dropdown shows 30-minute increments (12:00 AM through 11:30 PM). Pre-fills from original offer deadline.
- **Note field required:** Changed note from optional to required. Submit button disabled until note is provided.
- **Unit display:** Shows unit label from original offer (e.g., "/ page × 3 pages") as read-only text next to rate input.

### Files Changed
- `apps/vendor/src/components/jobs/NegotiateModal.tsx` — Rewrote modal: removed rate unit dropdown and editable total, added auto-calculation, current offer box, date+time deadline picker

---

## Session — March 25, 2026 (Vendor Negotiation Policy Awareness)

### Completed
- **Negotiation types:** Added `negotiation_allowed` and `counter_status` fields to `VendorStep` and `JobDetailJob` interfaces.
- **Counter-offer API:** Added `submitCounterOffer` function, `CounterOfferPayload` and `CounterOfferResponse` types to `vendorJobs.ts`. Calls `vendor-counter-offer` v2 edge function.
- **NegotiateModal component:** New modal for submitting counter-proposals. Pre-populates rate/total/deadline from current offer. Handles HTTP 403 (not allowed), 410 (expired), 409 (already pending). Shows different success toast for auto-accepted vs queued proposals.
- **Conditional Negotiate button (JobBoard):** Only shows on offered jobs when `negotiation_allowed === true`. Disabled when `counter_status === 'proposed'` (pending review). Re-enabled when rejected.
- **Negotiation indicators (JobBoard cards):** Shows "Open to negotiation" for negotiable offers with no counter. Shows counter status badges (pending/accepted/rejected) when applicable.
- **Negotiation indicators (JobDetailModal):** Shows "This offer is open to negotiation" or "Fixed terms — accept or decline" in Language & Rate section. Negotiate button in footer actions when allowed.

### Files Changed
- `apps/vendor/src/api/vendorJobs.ts` — Added negotiation fields to types, added `submitCounterOffer` API function
- `apps/vendor/src/components/jobs/NegotiateModal.tsx` — New file: counter-offer modal component
- `apps/vendor/src/components/jobs/JobBoard.tsx` — Added conditional Negotiate button, negotiation indicators, counter status badges, NegotiateModal rendering
- `apps/vendor/src/components/jobs/JobDetailModal.tsx` — Added negotiation indicators in rate section, Negotiate button in footer, NegotiateModal rendering

---

## Session — March 25, 2026 (Vendor Portal Audit Fixes)

### Completed
- **FIX 1 (Critical):** `acceptStep` now sends `offer_id` in request body alongside `step_id`. AcceptConfirmModal passes `step.offer_id` to the call.
- **FIX 2 (Critical):** `declineStep` now sends `offer_id` in request body alongside `step_id` and `reason`. DeclineModal passes `step.offer_id` to the call.
- **FIX 3 (Minor):** Removed dead `getSourceFiles` function and its `SourceFilesResponse` type from `vendorJobs.ts`. No callers existed.
- **FIX 4 (Minor):** Deleted 4 old stub edge function directories: `vendor-accept-job`, `vendor-decline-job`, `vendor-upload-delivery`, `vendor-get-source-files`.
- **FIX 5 (Minor):** AcceptConfirmModal now handles HTTP 410 (expired offer) with a specific "This offer has expired" error message and refreshes the job list. `acceptStep` return type changed to `{ status, data }` to expose HTTP status code.

### Files Changed
- `apps/vendor/src/api/vendorJobs.ts` — Added `offer_id` param to `acceptStep`/`declineStep`, removed `getSourceFiles`, changed `acceptStep` return type for 410 handling
- `apps/vendor/src/components/jobs/JobActionModals.tsx` — Pass `offer_id` in accept/decline calls, handle 410 expired offer
- `supabase/functions/vendor-accept-job/` — Deleted (dead stub)
- `supabase/functions/vendor-decline-job/` — Deleted (dead stub)
- `supabase/functions/vendor-upload-delivery/` — Deleted (dead stub)
- `supabase/functions/vendor-get-source-files/` — Deleted (dead stub)

---

## Session — March 25, 2026 (Job Detail Modal Phase 2 — Rich Detail)

### Completed
- **Inline PDF Preview:** Source, reference, and delivered PDF files can be previewed inline via iframe toggle (Preview/Hide button). Non-PDF files show Download only.
- **Per-File Document Details (Expandable):** Volume section shows collapsed summary ("3 documents · 2,450 words · 8 pages") with click-to-expand per-file details showing word count, page count, file type, file size, and Preview/Download buttons. Documents matched to source files by filename.
- **Previous Step Deliverables:** Step 2+ jobs show a distinct blue-tinted section ("Files from Previous Step") with explanatory text, filtering source_files by `source === "previous_step"`. Step 1 jobs show "Source Files" only.
- **Reference Files Section:** Green-tinted section with reference materials, shown only when reference_files exist. Same preview/download behavior.
- **Enhanced Revision Context:** Amber section with revision number, PM feedback in highlighted block, previous delivery files, original source files, compare guidance text, and "Deliver Revision" CTA. Positioned prominently after Deadline section.
- **Customer First Name Display:** Shows customer first name in Order Info section (extracted from `customer_name` field). Hidden when null.
- **FileRowWithPreview component:** New reusable component replacing FileRow, supports PDF preview toggle and color tinting for different sections (default/blue/green).
- Added `customer_name` to `JobDetailJob` interface.

### Files Changed
- `apps/vendor/src/api/vendorJobs.ts` — Added `customer_name` to `JobDetailJob`
- `apps/vendor/src/components/jobs/JobDetailModal.tsx` — Complete rewrite with Phase 2 features

---

## Session — March 25, 2026 (Enhanced Job Detail Modal)

### Completed
- **Job Detail Modal — Full enrichment (Phase 1):**
  - Modal now fetches from `vendor-get-job-detail` edge function on open with loading spinner
  - New sections: Order Info (order number, service, rush badge), Language & Rate (LP, rate, total, currency), Deadline & Timing (deadline with relative time, estimated delivery, offer expiry countdown), Volume (doc count, word count, page count + per-file breakdown), Source Files (with individual download buttons via signed URLs), Reference Files (conditional), Instructions (gray box), Revision Context (amber box with reason + previous delivery files), full Timeline (Offered → Approved with dates or dashes)
  - Expired offers show red "Expired" badge and disabled Accept button
  - Footer actions vary by status: Accept/Decline for offered, Deliver for active, Deliver Revision for revision_requested
  - Added `getJobDetail` API function and full TypeScript types (`JobDetailJob`, `JobDetailVolume`, `JobDetailFile`, `JobDetailResponse`)
  - Added `offer_id`, `expires_at`, `is_rush` fields to `VendorStep` interface

- **Job Board Cards — Enhanced info:**
  - Cards now clickable (entire card opens detail modal)
  - Added RUSH badge on cards for rush orders
  - Added offer expiry countdown badge on offered jobs
  - Rate and total displayed inline on cards
  - Action buttons use `stopPropagation` to prevent double-opening modal

### Files Changed
- `apps/vendor/src/api/vendorJobs.ts` — Added job detail types and `getJobDetail` function
- `apps/vendor/src/components/jobs/JobDetailModal.tsx` — Complete rewrite with enhanced layout
- `apps/vendor/src/components/jobs/JobBoard.tsx` — Enhanced cards with rush/expiry badges, clickable cards

---

## Session — March 24, 2026 (Profile Enhancements + Services & Rates Page)

### Completed
- **Profile page — Province & Tax auto-lookup:**
  - Added province dropdown (visible only when country = Canada), sourced from `tax_rates` DB table
  - Province selection auto-populates `tax_name` and `tax_rate` (both READ-ONLY)
  - Tax ID label changes dynamically based on tax type (HST Number / GST Number / GST/QST Number / etc.)
  - When country != Canada: province hidden, tax_name = "N/A", tax_rate = 0%
  - Created `lookup-tax-rate` edge function (GET, public, returns provinces list or single province tax info)

- **Services & Rates page (NEW — replaces old read-only rates view):**
  - Full rate card management: add, edit, remove service rates
  - Services grouped by category (Translation, Review & QA, Interpretation, Multimedia, Technology, Other)
  - Add Service modal: searchable service dropdown (grouped by category), rate, unit, currency, minimum charge, notes
  - Edit Rate modal: pre-filled, service/unit locked, editable rate/min charge/notes
  - Remove Rate: confirmation dialog, soft-deactivate (is_active = false)
  - Duplicate detection: 409 error when adding same service+unit combo
  - Created `vendor-manage-rates` edge function (POST with actions: get/add/update/remove)

- **Edge function updates:**
  - `vendor-update-profile`: added province_state, tax_name handling; auto-clears tax when country changes from Canada
  - `vendor-get-profile`: added tax_name to vendor select query

- **API layer:**
  - Added `lookupProvinces()`, `lookupTaxRate()`, `manageRates()` functions
  - Added types: Province, ManagedRate, ServiceOption, ManageRatesResponse
  - Updated VendorProfile and VendorFullProfile types with tax_name field

- **Navigation:** Renamed sidebar "Rates" to "Services & Rates"

### Files Changed
- `supabase/functions/lookup-tax-rate/index.ts` (NEW)
- `supabase/functions/vendor-manage-rates/index.ts` (NEW)
- `supabase/functions/vendor-update-profile/index.ts` (modified)
- `supabase/functions/vendor-get-profile/index.ts` (modified)
- `apps/vendor/src/api/vendorProfile.ts` (modified)
- `apps/vendor/src/api/vendorAuth.ts` (modified)
- `apps/vendor/src/components/profile/VendorProfile.tsx` (modified)
- `apps/vendor/src/components/profile/VendorRates.tsx` (rewritten)
- `apps/vendor/src/components/layout/VendorSidebar.tsx` (modified)

### Edge Functions to Deploy
```
supabase functions deploy lookup-tax-rate
supabase functions deploy vendor-manage-rates
supabase functions deploy vendor-update-profile
supabase functions deploy vendor-get-profile
```

---

## Session — March 24, 2026 (Vendor Portal Audit & Fixes)

### Completed
- **Full audit** of vendor portal (vendor.cethos.com) against feature checklist — identified 17 gaps
- **Database migration 010**: Move tax_id and tax_rate from vendor_payment_info to vendors table, add preferred_rate_currency, rename preferred_currency to payment_currency
- **Profile page overhaul** (`VendorProfile.tsx`):
  - Added editable Full Name field
  - Added editable City field
  - Added editable Country field (searchable dropdown with 100+ countries)
  - Added Preferred Rate Currency field (searchable dropdown with 76 currencies)
  - Added Tax ID (GST/HST/VAT) field — moved from Payment page
  - Added Tax Rate (%) field — moved from Payment page
  - New "Financial Details" section on profile page
- **Payment page fixes** (`PaymentInfo.tsx`):
  - Removed tax_id and tax_rate fields (moved to profile)
  - Added **Wise** payment method (6th option)
  - Added cheque **mailing address** fields
  - Added wire transfer **SWIFT/routing code** and **bank address** fields
  - Replaced hardcoded 4-currency dropdown with full **76-currency searchable dropdown**
  - Renamed "Preferred Currency" to "Payment Currency" with explanation
- **Language Pairs page** (`LanguagePairs.tsx`):
  - Replaced free-text inputs with **searchable dropdowns** (type-ahead, grouped by base language)
  - Added comprehensive **ISO 639-1 + BCP 47 language list** (~170 entries with regional variants)
  - Added **same-language validation** — blocks identical source/target (EN-US → EN-US)
  - Allows **locale variants** (EN-US → EN-CA is valid)
  - Display both language name and code
- **Dashboard** (`VendorDashboard.tsx`):
  - Added interactive **availability toggle** (dropdown: Available/Busy/Unavailable/Vacation/On Leave)
- **Shared components** created:
  - `SearchableSelect` — reusable combobox with type-ahead search, grouped options, clear button
  - `CurrencySelect` — currency-specific dropdown using SearchableSelect, format "CAD - Canadian Dollar (C$)"
- **Data files** created:
  - `data/languages.ts` — 170+ languages with ISO codes and regional variants
  - `data/currencies.ts` — 76 currencies with codes, names, symbols
  - `data/countries.ts` — 100+ countries matching recruitment app
- **Edge function updates**:
  - `vendor-update-profile` — now handles full_name, city, country, tax_id, tax_rate, preferred_rate_currency
  - `vendor-get-profile` — returns new vendor fields, updated payment_info select
  - `vendor-update-payment-info` — removed tax fields, added Wise method, renamed to payment_currency
- **New notification edge functions**:
  - `notify-vendor-job-offer` — email vendor when a job is assigned
  - `notify-vendor-deadline-reminder` — cron-compatible: finds jobs due in 24hrs, sends reminders
  - `notify-vendor-job-approved` — email vendor when delivery is approved
- **API type updates**:
  - `vendorProfile.ts` — PaymentInfo uses payment_currency, VendorFullProfile has tax_id/tax_rate/preferred_rate_currency
  - `vendorAuth.ts` — updateProfile accepts full_name, city, country, tax_id, tax_rate, preferred_rate_currency
- TypeScript strict mode passes with zero errors
- Vite production build succeeds

### Files Created
- `supabase/migrations/010_vendor_schema_updates.sql`
- `apps/vendor/src/components/shared/SearchableSelect.tsx`
- `apps/vendor/src/components/shared/CurrencySelect.tsx`
- `apps/vendor/src/data/languages.ts`
- `apps/vendor/src/data/currencies.ts`
- `apps/vendor/src/data/countries.ts`
- `supabase/functions/notify-vendor-job-offer/index.ts`
- `supabase/functions/notify-vendor-deadline-reminder/index.ts`
- `supabase/functions/notify-vendor-job-approved/index.ts`

### Files Modified
- `apps/vendor/src/components/profile/VendorProfile.tsx` — full rewrite with new fields
- `apps/vendor/src/components/profile/PaymentInfo.tsx` — tax removal, Wise, cheque/wire fixes, CurrencySelect
- `apps/vendor/src/components/profile/LanguagePairs.tsx` — searchable dropdowns, validation
- `apps/vendor/src/components/dashboard/VendorDashboard.tsx` — availability toggle
- `apps/vendor/src/api/vendorProfile.ts` — updated types
- `apps/vendor/src/api/vendorAuth.ts` — expanded updateProfile params
- `supabase/functions/vendor-update-profile/index.ts` — new fields
- `supabase/functions/vendor-get-profile/index.ts` — new fields, renamed payment column
- `supabase/functions/vendor-update-payment-info/index.ts` — removed tax, added Wise, renamed column

### Remaining Gaps (Not in Scope for This Session)
- Certification upload UI on profile page (edge function exists, no frontend)
- Vendor registration/application form (by design — handled at join.cethos.com)
- pg_cron setup for deadline-reminder-checker (SQL cron job needs to be registered in Supabase dashboard)
- Brevo email templates for new notification functions (IDs 20, 21, 22 are placeholders)

---

## Session — March 24, 2026 (Phase 2 — Full Vendor Portal Build)

### Completed
- Audited entire vendor portal codebase — mapped all built vs missing features
- Built 13 new Supabase edge functions for vendor portal:
  - `vendor-get-profile` — full profile with language pairs, rates, payment info, profile completeness
  - `vendor-update-availability` — toggle availability status (available/busy/vacation/unavailable)
  - `vendor-update-payment-info` — upsert payment method, bank details, tax info
  - `vendor-update-language-pairs` — add/remove/toggle language pairs with dedup
  - `vendor-update-rates` — submit rate change requests (flagged for admin review)
  - `vendor-upload-certification` — upload cert documents to Supabase Storage
  - `vendor-get-jobs` — list jobs with language name enrichment, pagination, status filter
  - `vendor-accept-job` — accept offered job (validates status)
  - `vendor-decline-job` — decline offered job with optional reason
  - `vendor-upload-delivery` — upload translated files to vendor-deliveries bucket
  - `vendor-get-source-files` — signed URLs for source documents (1hr expiry)
  - `vendor-get-invoices` — list invoices with job references and summary stats
  - `vendor-get-invoice-pdf` — signed URL for invoice PDF download
- Created 2 new database tables via migration:
  - `cvp_jobs` — job assignments with full lifecycle (offered → accepted → delivered → completed)
  - `cvp_payments` — invoice and payment tracking
- Created 2 Supabase Storage buckets: `vendor-deliveries`, `vendor-certifications`
- Built complete frontend for all missing vendor portal features:
  - **Language Pairs page** (`/languages`) — list active/inactive pairs, add new, toggle, remove
  - **Rates page** (`/rates`) — table view with service names, request rate change with inline form
  - **Payment Info page** (`/payment`) — method selector, dynamic bank/PayPal/e-Transfer fields, tax info
  - **Job Board page** (`/jobs`) — three-tab view (Offered/Active/Completed), accept/decline actions, deadline countdown
  - **Job Detail page** (`/jobs/:id`) — full job info, instructions, source file download, delivery upload, reviewer feedback
  - **Invoices page** (`/invoices`) — summary cards (total earned, pending, count), filterable table
  - **Invoice Detail page** (`/invoices/:id`) — full invoice breakdown, PDF download
- Enhanced **Dashboard** with:
  - Quick stats: language pairs count, active jobs, completed jobs, pending payments
  - Profile completeness progress bar
  - Offered jobs section (shows up to 3 pending offers)
  - Quick action cards for Profile, Security, Jobs
- Updated **Sidebar navigation** with 8 nav items: Dashboard, Profile, Languages, Rates, Payment, Jobs, Invoices, Security
- Created 3 new API modules:
  - `vendorProfile.ts` — getFullProfile, updateAvailability, updatePaymentInfo, updateLanguagePairs, updateRates, uploadCertification
  - `vendorJobs.ts` — getJobs, acceptJob, declineJob, uploadDelivery, getSourceFiles
  - `vendorInvoices.ts` — getInvoices, getInvoicePdf
- All edge functions deployed to Supabase via MCP
- Created `docs/CVP-VENDOR-PORTAL-ADMIN-PROMPT.md` — self-contained prompt for building admin-side vendor management in the CETHOS portal, covering:
  - Vendor management dashboard + detail page
  - Job assignment + delivery review workflow
  - Invoice/payment management
  - Rate change review queue
  - Profile health dashboard
  - Application review completion (Phase 1C)
- TypeScript strict mode passes with zero errors
- Vite production build succeeds

### Files Created
- `supabase/functions/vendor-get-profile/index.ts`
- `supabase/functions/vendor-update-availability/index.ts`
- `supabase/functions/vendor-update-payment-info/index.ts`
- `supabase/functions/vendor-update-language-pairs/index.ts`
- `supabase/functions/vendor-update-rates/index.ts`
- `supabase/functions/vendor-upload-certification/index.ts`
- `supabase/functions/vendor-get-jobs/index.ts`
- `supabase/functions/vendor-accept-job/index.ts`
- `supabase/functions/vendor-decline-job/index.ts`
- `supabase/functions/vendor-upload-delivery/index.ts`
- `supabase/functions/vendor-get-source-files/index.ts`
- `supabase/functions/vendor-get-invoices/index.ts`
- `supabase/functions/vendor-get-invoice-pdf/index.ts`
- `supabase/migrations/009_cvp_jobs_and_payments.sql`
- `apps/vendor/src/api/vendorProfile.ts`
- `apps/vendor/src/api/vendorJobs.ts`
- `apps/vendor/src/api/vendorInvoices.ts`
- `apps/vendor/src/components/profile/LanguagePairs.tsx`
- `apps/vendor/src/components/profile/VendorRates.tsx`
- `apps/vendor/src/components/profile/PaymentInfo.tsx`
- `apps/vendor/src/components/jobs/JobBoard.tsx`
- `apps/vendor/src/components/jobs/JobDetail.tsx`
- `apps/vendor/src/components/invoices/InvoiceList.tsx`
- `apps/vendor/src/components/invoices/InvoiceDetail.tsx`
- `docs/CVP-VENDOR-PORTAL-ADMIN-PROMPT.md`

### Files Modified
- `apps/vendor/src/App.tsx` — added 7 new routes (languages, rates, payment, jobs, jobs/:id, invoices, invoices/:id)
- `apps/vendor/src/components/layout/VendorSidebar.tsx` — added 5 new nav items
- `apps/vendor/src/components/dashboard/VendorDashboard.tsx` — enhanced with stats, completeness, offered jobs

### Next Steps
- Use `CVP-VENDOR-PORTAL-ADMIN-PROMPT.md` to build admin pages in the CETHOS portal repo
- Build Phase 1C edge functions (approve, reject, negotiate, waitlist) — see admin prompt
- Build Phase 1D edge functions (profile health cron jobs)
- Set up Netlify deployment for vendor.cethos.com
- End-to-end testing: login → dashboard → accept job → upload delivery → view invoice

---

## Session — March 24, 2026 (Phase 2 — Vendor Auth System + Core Shell)

### Completed
- Built vendor portal authentication system with custom auth (not Supabase Auth/GoTrue)
- Created 6 Supabase edge functions for vendor auth:
  - `vendor-auth-otp-send` — sends 6-digit OTP via Brevo email or SMS, rate limiting (60s), masking helpers
  - `vendor-auth-otp-verify` — verifies OTP code, creates 30-day session, returns vendor profile
  - `vendor-auth-password` — bcrypt password login with session creation
  - `vendor-auth-session` — validates Bearer token, updates last_seen_at, returns vendor + session data
  - `vendor-auth-logout` — deletes session from DB
  - `vendor-set-password` — set/change password with current password verification, strength validation
- Set up vendor portal frontend app (`apps/vendor/`) with React + Vite + TypeScript + Tailwind CSS
- Built complete frontend:
  - **API layer** (`src/api/vendorAuth.ts`) — typed fetch wrappers for all 6 edge functions
  - **Auth context** (`src/context/VendorAuthContext.tsx`) — session persistence via localStorage, auto-validate on mount, login/logout/refresh helpers
  - **LoginPage** — centered card with tab switcher (Email Code / Password)
  - **OtpLoginForm** — two-step flow: request code (email/SMS channel selector) → enter 6-digit code (with resend countdown)
  - **OtpInput** — 6-box digit input with auto-advance, backspace navigation, paste support
  - **PasswordLoginForm** — email + password with show/hide toggle, "forgot password" link to OTP tab
  - **VendorShell** — authenticated layout with collapsible sidebar + header + Outlet
  - **VendorSidebar** — nav links (Dashboard, Profile, Security) with active state highlighting, mobile responsive
  - **VendorHeader** — vendor name, availability status badge, logout button
  - **VendorDashboard** — placeholder welcome page
  - **VendorProfile** — display-only profile with all vendor fields
  - **SetPasswordForm** — current/new/confirm password with strength indicator (weak/good/strong)
- Protected routes redirect to `/login` when no valid session
- TypeScript strict mode passes with zero errors
- Vite production build succeeds

### Files Created
- `supabase/functions/vendor-auth-otp-send/index.ts`
- `supabase/functions/vendor-auth-otp-verify/index.ts`
- `supabase/functions/vendor-auth-password/index.ts`
- `supabase/functions/vendor-auth-session/index.ts`
- `supabase/functions/vendor-auth-logout/index.ts`
- `supabase/functions/vendor-set-password/index.ts`
- `apps/vendor/package.json`
- `apps/vendor/index.html`
- `apps/vendor/vite.config.ts`
- `apps/vendor/tsconfig.json`
- `apps/vendor/tsconfig.app.json`
- `apps/vendor/tsconfig.node.json`
- `apps/vendor/src/index.css`
- `apps/vendor/src/main.tsx`
- `apps/vendor/src/App.tsx`
- `apps/vendor/src/api/vendorAuth.ts`
- `apps/vendor/src/context/VendorAuthContext.tsx`
- `apps/vendor/src/components/auth/LoginPage.tsx`
- `apps/vendor/src/components/auth/OtpLoginForm.tsx`
- `apps/vendor/src/components/auth/PasswordLoginForm.tsx`
- `apps/vendor/src/components/auth/OtpInput.tsx`
- `apps/vendor/src/components/layout/VendorShell.tsx`
- `apps/vendor/src/components/layout/VendorSidebar.tsx`
- `apps/vendor/src/components/layout/VendorHeader.tsx`
- `apps/vendor/src/components/dashboard/VendorDashboard.tsx`
- `apps/vendor/src/components/profile/VendorProfile.tsx`
- `apps/vendor/src/components/profile/SetPasswordForm.tsx`

### Files Removed
- `apps/vendor/src/placeholder.ts` — replaced with full vendor app

### Next Steps
- Deploy 6 new edge functions to Supabase (`supabase functions deploy`)
- Create database tables: `vendors`, `vendor_auth`, `vendor_otp`, `vendor_sessions` (if not yet migrated)
- Set up Netlify site for `vendor.cethos.com` pointing to `apps/vendor/`
- Set `VITE_SUPABASE_URL` env var in Netlify
- Test OTP email flow end-to-end
- Test SMS flow (may need Brevo sender name registration)
- Build out vendor dashboard and profile management features

---

## Session — February 18, 2026 (Phase 1B — Testing Pipeline)

### Completed
- Built `cvp-send-tests` edge function (`supabase/functions/cvp-send-tests/index.ts`)
  - Matches tests from `cvp_test_library` to each pending `cvp_test_combinations` row
  - Prefers matching difficulty (from AI prescreen suggestion), falls back to any available
  - Selects least-recently-used test to distribute load
  - Creates `cvp_test_submissions` records with 48hr token expiry
  - Updates combination statuses, test library usage stats
  - Sends V3 batch test invitation email via Brevo with test links
  - Handles `no_test_available` case gracefully (flags for staff)
- Built `cvp-get-test` edge function (`supabase/functions/cvp-get-test/index.ts`)
  - Validates token, checks expiry and submission status
  - Returns test content (source text, instructions, LQA flawed translation if applicable)
  - Tracks views (first_viewed_at, view_count)
  - Returns saved draft content for resume capability
  - Never exposes reference translations or answer keys to applicant
  - Returns MQM dimensions for LQA review tests
- Built `cvp-save-test-draft` edge function (`supabase/functions/cvp-save-test-draft/index.ts`)
  - Auto-saves draft content every 60 seconds from frontend
  - Validates token, checks expiry and submission status
  - Updates status to `draft_saved` on first save
- Built `cvp-submit-test` edge function (`supabase/functions/cvp-submit-test/index.ts`)
  - Enforces one submission per token (strict)
  - Stores submitted content and optional notes
  - Updates combination and application statuses
  - Checks if all combinations submitted to update app status accordingly
  - Sends V7 Test Received confirmation email
  - Fire-and-forget trigger to `cvp-assess-test`
- Built `cvp-assess-test` edge function (`supabase/functions/cvp-assess-test/index.ts`)
  - Claude AI (claude-sonnet-4-6) assessment with MQM Core dimensions
  - Translation tests: Accuracy (35%), Fluency (25%), Terminology (20%), Formatting (10%), Certification-readiness (10%)
  - LQA tests: errors identified/missed/false positives, category accuracy, severity accuracy, comment quality
  - Scoring thresholds: >=80 auto-approve, 65-79 staff review, <65 auto-reject
  - Retry on first failure, fall back to staff_review on second failure (AI fallback rule)
  - Updates submission, combination, and application statuses
  - Updates test library pass/fail stats
  - Queues rejection email with 48hr window + 6-month cooldown for auto-reject
- Built `cvp-check-test-followups` cron function (`supabase/functions/cvp-check-test-followups/index.ts`)
  - Day 2: 24hr reminder email (V4) — 24 hours before token expiry
  - Day 3: Token expired notification (V5) — marks submission as expired
  - Day 7: Final chance email (V6) — applicant can request new link
  - Day 10: Auto-archive — archives application if no tests submitted
  - Processes in batches of 50, idempotent (safe to run multiple times)
  - Each email tracked independently per submission (reminder_day2/3/7_sent_at)
- Built `TestSubmission` page (`apps/recruitment/src/pages/TestSubmission.tsx`)
  - Token-based access at `/test/:token` — no login required
  - Loading, error (expired/already submitted/invalid), and submitted states
  - Displays test instructions, source text, and countdown timer
  - LQA mode: shows flawed translation + MQM category guide
  - Auto-saves draft every 60 seconds
  - Save draft button + submit button with confirmation dialog
  - Expiry warning when < 2 hours remaining
  - Source file download link when applicable
  - Mobile responsive, clean professional design
- Added `/test/:token` route to App.tsx

### Files Created
- `supabase/functions/cvp-send-tests/index.ts`
- `supabase/functions/cvp-get-test/index.ts`
- `supabase/functions/cvp-save-test-draft/index.ts`
- `supabase/functions/cvp-submit-test/index.ts`
- `supabase/functions/cvp-assess-test/index.ts`
- `supabase/functions/cvp-check-test-followups/index.ts`
- `apps/recruitment/src/pages/TestSubmission.tsx`

### Files Modified
- `apps/recruitment/src/App.tsx` — added `/test/:token` route

### Next Steps
- Deploy new edge functions to Supabase
- Create Brevo email templates V3, V4, V5, V6, V7
- Register `cvp-check-test-followups` as pg_cron job (every hour)
- Build test library admin UI in CETHOS portal (separate repo)
- Begin Phase 1C — review, negotiation, and approval pipeline

---

## Session — February 18, 2026 (Admin Pages → Portal Integration Prompt)

### Completed
- Removed admin pages (`RecruitmentQueue.tsx`, `ApplicationDetail.tsx`) from recruitment app — they belong in the CETHOS portal at `portal.cethos.com`, not in `join.cethos.com`
- Removed admin routes from `App.tsx`
- Created `docs/CVP-ADMIN-INTEGRATION-PROMPT.md` — self-contained prompt for integrating admin recruitment pages into the existing CETHOS portal codebase, including:
  - Full database schema reference for all CVP tables (cvp_applications, cvp_test_combinations, cvp_test_submissions)
  - AI pre-screening result JSON structures (translator, cognitive debriefing, fallback)
  - Complete page specs for queue + detail pages
  - All Supabase query patterns
  - Display constants and form option labels
  - Business rules (rejection window, cooldown, tier override, thresholds)

### Files Created
- `docs/CVP-ADMIN-INTEGRATION-PROMPT.md`

### Files Removed
- `apps/recruitment/src/pages/admin/RecruitmentQueue.tsx`
- `apps/recruitment/src/pages/admin/ApplicationDetail.tsx`

### Files Modified
- `apps/recruitment/src/App.tsx` — removed admin routes

### Next Steps
- Use `CVP-ADMIN-INTEGRATION-PROMPT.md` in a Claude Code session on the CETHOS portal repo to build the admin pages there
- Begin Phase 1B — testing pipeline in this repo

---

## Session — February 18, 2026 (Phase 1A — Admin Application Detail Page)

### Completed
- Built admin application detail page (`apps/recruitment/src/pages/admin/ApplicationDetail.tsx`)
  - Three-column layout: applicant info (left), stage-specific content (centre), staff actions (right)
  - **Left panel:** Contact info, professional background (translator + cognitive debriefing paths), certifications, CAT tools, services, rate expectations, work samples, applicant notes
  - **Centre panel:** AI pre-screening results with score breakdown (translator: demand match, certification quality, experience consistency, sample quality, rate assessment; cognitive debriefing: COA/PRO experience, guideline familiarity, interviewing skills, language fluency, report writing); red flags display; AI fallback indicator; test combinations with per-combination status cards, test scores, token expiry countdowns; negotiation history timeline; reapplication cooldown notice
  - **Right panel:** Editable staff notes with save; tier override dropdown (translator only); decision buttons (Approve, Reject, Waitlist, Request Info); rejection email editor with 48hr interception window; rejection intercept action; waitlist details; application timeline
- Added `/admin/recruitment/:id` route to App.tsx
- TypeScript strict mode passes with zero errors
- Vite production build succeeds

### Files Created
- `apps/recruitment/src/pages/admin/ApplicationDetail.tsx`

### Files Modified
- `apps/recruitment/src/App.tsx` — added detail page route

### Next Steps
- Begin Phase 1B — testing pipeline (test library admin UI, send-tests edge function, test page)

---

## Session — February 18, 2026 (Phase 1A — Edge Functions + Admin Queue)

### Completed
- Built `cvp-submit-application` edge function (`supabase/functions/cvp-submit-application/index.ts`)
  - Validates input, checks reapplication cooldown
  - Creates `cvp_applications` row with all fields per schema
  - Creates `cvp_test_combinations` rows (one per language pair + domain + service type)
  - Generates application number (APP-YY-NNNN format)
  - Sends V1 confirmation email via Brevo
  - Fire-and-forget trigger to `cvp-prescreen-application`
- Built `cvp-prescreen-application` edge function (`supabase/functions/cvp-prescreen-application/index.ts`)
  - Calls Claude API (claude-sonnet-4-6) with structured prompts for translator and cognitive debriefing paths
  - Translator: scores 0-100, routes by threshold (>=70 proceed, 50-69 staff review, <50 reject)
  - Cognitive debriefing: always routes to staff_review (AI advisory only per spec)
  - AI fallback: on any failure, falls back to staff_review status (never blocks pipeline)
  - Assigns tier (standard/senior/expert) based on AI suggestion
  - For auto-rejects: queues rejection email with 48hr window, sets 6-month reapply cooldown
  - Sends V2 (passed) or V8 (under review) emails via Brevo
- Created shared Brevo email helper (`supabase/functions/_shared/brevo.ts`)
  - Template ID constants for all 17 Brevo templates (V1–V17)
  - `sendBrevoEmail()` utility function with error handling
- Built admin recruitment queue page (`apps/recruitment/src/pages/admin/RecruitmentQueue.tsx`)
  - Four tabs: Needs Attention, In Progress, Decided, Waitlist
  - Per-tab application counts
  - Sortable columns: name, AI score, applied date
  - Search by name, email, or application number
  - Color-coded status badges and AI score indicators
  - Tier display, days-since-activity counter
  - Link to detail page (placeholder route)
- Added `/admin/recruitment` route to the app

### Files Created
- `supabase/functions/cvp-submit-application/index.ts`
- `supabase/functions/cvp-prescreen-application/index.ts`
- `supabase/functions/_shared/brevo.ts`
- `apps/recruitment/src/pages/admin/RecruitmentQueue.tsx`

### Files Modified
- `apps/recruitment/src/App.tsx` — added admin route

### Next Steps
- Deploy edge functions to Supabase (`supabase functions deploy`)
- Create Brevo email templates V1, V2, V8 in the Brevo dashboard
- Build admin application detail page (`/admin/recruitment/:id`)
- Begin Phase 1B — testing pipeline

---

## Session — February 18, 2026 (Phase 1A — Project Scaffold + Application Form)

### Completed
- Set up monorepo structure: `/apps/recruitment`, `/apps/vendor` (placeholder), `/supabase/`
- Scaffolded recruitment app with Vite + React + TypeScript
- Installed and configured Tailwind CSS v4 (via `@tailwindcss/vite`)
- Installed dependencies: Supabase JS client, React Hook Form, Zod v4, React Router, Lucide icons
- Configured Supabase client (`src/lib/supabase.ts`) using `anon` key via env vars
- Created `.env.example` with required environment variables
- Built complete application form UI for **Translator / Reviewer** path (all 8 sections per spec)
- Built complete application form UI for **Cognitive Debriefing Consultant** path (all sections per spec)
- Built role type selector that dynamically switches between both form paths
- Built reusable components: Layout, FormSection, FormField, LanguagePairRow
- Built Zod validation schemas for both translator and cognitive debriefing forms
- Built confirmation page (`/apply/confirmation`) with application number display
- Set up React Router with routes: `/apply`, `/apply/confirmation`, `/` redirect
- Created Netlify config with SPA redirect rule
- Created all 8 database migration files (001–008) matching `CVP-DATABASE-SCHEMA.md` exactly
- TypeScript strict mode passes with zero errors
- Vite production build succeeds

### Files Created
- `apps/recruitment/` — full Vite + React + TS app
- `apps/recruitment/src/pages/Apply.tsx` — main application form (translator + cognitive debriefing)
- `apps/recruitment/src/pages/Confirmation.tsx` — post-submission confirmation page
- `apps/recruitment/src/components/Layout.tsx` — page layout with header + footer
- `apps/recruitment/src/components/FormSection.tsx` — reusable form section wrapper
- `apps/recruitment/src/components/FormField.tsx` — reusable labeled form field
- `apps/recruitment/src/components/LanguagePairRow.tsx` — dynamic language pair + domain row
- `apps/recruitment/src/lib/supabase.ts` — Supabase client config
- `apps/recruitment/src/lib/schemas.ts` — Zod validation schemas
- `apps/recruitment/src/lib/constants.ts` — form option constants (countries, domains, etc.)
- `apps/recruitment/src/hooks/useLanguages.ts` — hook to fetch languages from Supabase
- `apps/recruitment/src/types/application.ts` — TypeScript type definitions
- `apps/recruitment/netlify.toml` — Netlify build + redirect config
- `apps/recruitment/.env.example` — environment variables template
- `apps/vendor/src/placeholder.ts` — Phase 2 placeholder
- `supabase/migrations/001_cvp_test_library.sql`
- `supabase/migrations/002_cvp_applications.sql`
- `supabase/migrations/003_cvp_test_combinations.sql`
- `supabase/migrations/004_cvp_test_submissions.sql`
- `supabase/migrations/005_cvp_translators.sql`
- `supabase/migrations/006_cvp_profile_nudges.sql`
- `supabase/migrations/007_cvp_rls_policies.sql`
- `supabase/migrations/008_cvp_add_translator_fk.sql`

### Next Steps
- Run DB migrations against Supabase (`supabase db push` or apply manually)
- Set up environment variables (Supabase anon key)
- Build `cvp-submit-application` edge function
- Build `cvp-prescreen-application` edge function (Claude AI integration)
- Create Brevo email templates V1, V2, V8
- Build admin recruitment queue (basic list view)

---

## Session — February 18, 2026 (Repo Setup)

### Completed
- Created `/docs/` directory and moved all planning docs into it (matches path references in documents)
- Created `CLAUDE.md` at repo root — Claude Code auto-reads this file on every session
- `CLAUDE.md` contains project rules, tech stack, business rules, and pointers to detailed docs

### Files Changed
- `docs/CVP-MASTER-PLAN.md` — moved from repo root to `/docs/`
- `docs/CVP-DATABASE-SCHEMA.md` — moved from repo root to `/docs/`
- `docs/CVP-CLAUDE-CODE-INSTRUCTIONS.md` — moved from repo root to `/docs/`
- `docs/CVP-PROGRESS-LOG.md` — moved from repo root to `/docs/`
- `CLAUDE.md` — created at repo root (new file)

### Next Steps
- Begin Phase 1A tasks (see list below)

---

## Session — February 18, 2026 (Planning)

### Completed
- Full recruitment plan defined through Q&A with Raminder
- CVP-MASTER-PLAN.md created
- CVP-DATABASE-SCHEMA.md created
- CVP-CLAUDE-CODE-INSTRUCTIONS.md created
- CVP-PROGRESS-LOG.md created (this file)

### Decisions Made This Session
- Integration: Shared Supabase project, edge function API layer
- Table prefix: `cvp_`
- Recruitment URL: `join.cethos.com`
- Vendor portal URL: `vendor.cethos.com` (Phase 2)
- Repo: `cethos-vendor` (monorepo, Claude Code)
- Stack: React + Vite + TypeScript + Tailwind
- Two applicant types: Translator and Cognitive Debriefing Consultant
- Test types: Translation, Translation + Review, LQA Review (MQM Core)
- Approval granularity: per language pair + domain + service type combination
- AI scoring thresholds: ≥80 auto-approve, 65–79 staff review, <65 auto-reject
- Rejection flow: AI drafts email, 48hr staff interception window
- Rate negotiation: per translator tier (Standard/Senior/Expert), one counter allowed
- Follow-up sequence: Day 1, 2, 3, 7, 10 (archive)
- Profile health checks: weekly cron, 5 triggers, 30-day suppression
- Performance scoring: Phase 2 (schema ready from Phase 1)

### Nothing Built Yet
All tasks in Phase 1A are pending.

### Next Steps (Phase 1A — Week 1)
- [ ] Create `cethos-vendor` repository
- [ ] Set up monorepo structure with `/apps/recruitment` and `/apps/vendor`
- [ ] Configure two Netlify sites from same repo
- [ ] Set up Supabase client in recruitment app
- [ ] Run DB migration for all Phase 1 cvp_ tables
- [ ] Build application form UI (translator path)
- [ ] Build application form UI (cognitive debriefing path)
- [ ] Build `cvp-submit-application` edge function
- [ ] Build `cvp-prescreen-application` edge function
- [ ] Create Brevo templates V1, V2, V8
- [ ] Build admin recruitment queue (basic list view)

---

## Phase Status Overview

| Phase | Name | Status |
|---|---|---|
| 1A | Foundation — form + pre-screen | ✅ Complete |
| 1B | Testing pipeline | ✅ Complete (edge functions + frontend + cron) |
| 1C | Review, negotiation, approval | ⬜ Not started |
| 1D | Profile health system | ⬜ Not started |
| 2 | Vendor working portal | 🟡 In progress — auth + core shell + profile + jobs + invoices built |

---

## Key Files

| File | Purpose | Location |
|---|---|---|
| CVP-MASTER-PLAN.md | Full system plan and specifications | /docs/ |
| CVP-DATABASE-SCHEMA.md | All table definitions and RLS policies | /docs/ |
| CVP-CLAUDE-CODE-INSTRUCTIONS.md | Prompt templates and rules for Claude Code | /docs/ |
| CVP-PROGRESS-LOG.md | This file — session history | /docs/ |

---

## Environment Setup Checklist

- [ ] Supabase project confirmed: lmzoyezvsjgsxveoakdr
- [ ] `cethos-vendor` repo created on GitHub
- [ ] Netlify site 1 created: join.cethos.com
- [ ] Netlify site 2 created: vendor.cethos.com (Phase 2 — can wait)
- [ ] DNS records configured for join.cethos.com
- [ ] Supabase secrets set: ANTHROPIC_API_KEY, BREVO_API_KEY
- [ ] DB migrations run successfully
- [ ] Brevo sender domain verified for join.cethos.com emails

---

## 2026-04-22 — Trainings module (vendor-management)

Built a generic staff training engine in the CETHOS admin portal and seeded the first module, **Vendor Management**, covering every existing vendor-management feature.

**DB (`D:\cethos-vendor\supabase\migrations\`):**
- `011_cvp_trainings.sql` — 4 new tables (`cvp_trainings`, `cvp_training_lessons`, `cvp_training_assignments`, `cvp_training_lesson_progress`), RLS helpers (`cvp_is_training_admin`, `cvp_is_active_staff`, `cvp_current_staff_id`), 11 RLS policies. Applied to `lmzoyezvsjgsxveoakdr`.
- `012_seed_vendor_management_training.sql` — seeds 1 training + 11 lessons (orientation → recruitment queue → application detail → test stage → assessment → negotiation → staff decisions → vendor directory → vendor detail tabs → messaging/tasks/nudges → cheat sheet). Idempotent via `ON CONFLICT (slug)`.

**Portal UI (`D:\cethos\portal\cethos_app_figma_design_v1\`):**
- New sidebar section "Trainings" (teal badge for unfinished assignments) + child link "Vendor Management" (`client/components/admin/AdminLayout.tsx`).
- Routes added (`client/App.tsx`): `/admin/trainings`, `/admin/trainings/:slug`, `/admin/trainings/:slug/assign`, `/admin/trainings/:slug/:lessonSlug`.
- Pages (`client/pages/admin/trainings/`): `TrainingsList.tsx`, `TrainingOverview.tsx`, `TrainingLesson.tsx` (react-markdown + remark-gfm, screenshot zoom, key-rule callouts, "try it yourself" deep link, "I've read this" button), `TrainingAssign.tsx` (admin-only multi-select + due date + current-assignee list).
- Data layer: `client/lib/trainings.ts` — all Supabase queries, RLS-aware. Acknowledging the last lesson auto-stamps `completed_at` on the assignment.

**Curriculum doc:**
- `docs/TRAINING-VENDOR-MANAGEMENT-CURRICULUM.md` — canonical feature inventory (24 features grouped into 11 lessons) with rule citations and a smoke-test log table.

**Assigned for role-path testing:** `raminder@cethoscorp.com` (reviewer).

**Screenshots pending:** `client/public/training/vendor-management/` created and empty. Live screenshots were not captured in this session because admin UI login requires staff credentials. `TrainingLesson.tsx` degrades gracefully with an inline "Screenshot not yet captured" placeholder. Next step: log in as staff, walk through each lesson's `route_reference`, capture to the paths listed in each lesson's `screenshot_paths` array.

---

## 2026-04-23 — Mailgun migration (outbound + inbound Phase 1)

Migrated all CVP transactional + operational email from Brevo to **Mailgun EU**. Added inbound applicant email handling with Phase-1 scope: unsubscribe detection + AI auto-reply pointing to `vm@cethos.com`.

**Outbound:**
- New transport: `supabase/functions/_shared/mailgun.ts` with `sendMailgunEmail` (honours `do_not_contact` gate) and `sendMailgunOperationalEmail` (ungated, for admin/OTP emails).
- New template bundle: `supabase/functions/_shared/email-templates.ts` — 17 inline HTML templates V1–V17 (ship changes in code, no Mailgun dashboard drift).
- Swapped 15 call sites: `cvp-submit-application`, `cvp-prescreen-application`, `cvp-send-tests`, `cvp-submit-test`, `cvp-check-test-followups`, `cvp-approve-application`, `cvp-send-queued-rejections`, `cvp-request-info`, `cvp-daily-recruitment-status`, `vendor-auth-otp-send`, `vendor-auth-invite`, `notify-vendor-job-offer`, `notify-vendor-job-approved`, `notify-vendor-deadline-reminder`. `_shared/brevo.ts` left in place for 1-week rollback window; delete later.

**Inbound (Phase 1):**
- Migration `014_cvp_inbound_emails.sql` — new `cvp_inbound_emails` table + `do_not_contact` / `do_not_contact_at` / `do_not_contact_source` columns on `cvp_applications`, with RLS (staff read-only; inserts via service role only).
- New edge function `cvp-inbound-email` — verifies Mailgun HMAC signature, parses multipart, matches sender to an application, regex+Claude confirms unsubscribe intent, generates a polite AI auto-reply in the sender's language, logs every inbound.
- Route to configure in Mailgun dashboard: `match_recipient("recruiting@vendors.cethos.com") → forward(<fn url>) + stop()`.

**Secrets to add in Supabase** (see `docs/MAILGUN-SETUP.md` for full checklist):
```
MAILGUN_API_KEY
MAILGUN_DOMAIN=vendors.cethos.com
MAILGUN_REGION=eu
MAILGUN_FROM_EMAIL=noreply@vendors.cethos.com
MAILGUN_FROM_NAME=CETHOS Vendor Portal
MAILGUN_REPLY_TO=recruiting@vendors.cethos.com
MAILGUN_WEBHOOK_SIGNING_KEY
CVP_SUPPORT_EMAIL=vm@cethos.com
```

**Docs:**
- `docs/MAILGUN-SETUP.md` — secrets, DNS (SPF/DKIM/MX EU), route config, smoke tests, future phases.
- Full multi-phase plan at `C:/Users/RaminderShah/.claude/plans/mailgun-inbound-outbound.md`.

**Not yet done (user applies these):**
- Apply migration 014 (`supabase db push`).
- Deploy `cvp-inbound-email` + redeploy the 14 swapped functions (`supabase functions deploy <name>`).
- Add the 8 secrets above in Supabase.
- Add DNS records for `vendors.cethos.com` in Mailgun EU (MX required for inbound).
- Create the Mailgun Route.
- Run Section 5 smoke tests from `MAILGUN-SETUP.md`.

## 2026-07-08 — Interview moderator console (My Interviews)

Vendors who moderate CETHOS research-panel interviews (linked via
`rp_interviewers.vendor_id`) get a **My Interviews** console.

- New edge function `vendor-interviews` (deployed, `--no-verify-jwt`, self-auth
  via `vendor_sessions` bearer token). Actions: `list` (the vendor's sessions +
  participants), `complete` (verifies slot ownership, calls the CETHOS
  `rp_complete_session` RPC to set booking status + create pending payments, and
  upserts `rp_moderator_feedback` per participant).
- Frontend: `api/vendorInterviews.ts`, `components/interviews/MyInterviewsPage.tsx`,
  route `/interviews`, and a gated "My Interviews" sidebar item (shown only when
  the vendor has >=1 session).
- Completing a session releases the participants' payment + feedback step on the
  CETHOS side (interview-schedule cron sends the combined email).
- Version bumped to 2026.7.1. The `rp_moderator_feedback` table + `rp_complete_session`
  RPC live in the CETHOS admin repo (rp_ prefix); this repo only calls them via
  the service-role edge function.

---

## 2026-09-04 — Pre-delivery quality self-check in Deliver Files (v2026.9.0)

When a job's client + service have an applicable QA checklist in the CETHOS QMS
(first rollout: Welocalize × Cognitive Debriefing, QA-CL-001 sections A–H), the
vendor must complete a self-check before delivering. SOP-043 v2 §6; the admin
repo (PR #1756) shows the declarations to the internal reviewer, whose own
checklist remains the only release gate.

- `DeliverModal` renders the checklist (Pass/Fail/N-A per item, justification
  required for N/A); Submit disabled until complete; a Fail flags the item for
  the reviewer without blocking delivery.
- New Netlify function `get-selfcheck` (`/sb/get-selfcheck`, direct Postgres,
  session auth) + Supabase function `vendor-get-selfcheck` (deployed).
- `vendor-deliver-step` (deployed v113) validates + stores answers server-side
  via `qms_save_step_selfcheck` BEFORE uploading files; incomplete → 422 with
  the missing item refs.
- QMS objects (`qms.step_qa_selfchecks`, RPCs, `internal_only` item flag) live
  in the admin repo's migrations — this repo only calls the RPCs through the
  service-role edge function.
- Vendor portal version bumped to 2026.9.0.

---

## 2026-09-16 — Vendor portal Netlify → Vercel migration (repo side) — Egypt unblock

**Why:** Vendors in Egypt cannot reach vendor.cethos.com — Egyptian ISPs block
Netlify's shared edge IPs (the same class of national-network blocking that
originally forced the /sb direct-Postgres proxy when Supabase's HTTPS edge was
unreachable). The admin portal already moved to Vercel; this ports the vendor
app's hosting the same way. Netlify stays live and untouched until DNS flips.

- `apps/vendor/api/sb.ts` — ONE Vercel serverless function hosting all 43
  Netlify Functions unchanged: static imports of every handler + a route map
  mirroring netlify.toml's /sb redirects (incl. /.well-known/jwks.json →
  jwks). Adapts (req,res) ⇄ Netlify event/{statusCode,headers,
  multiValueHeaders,body}; multi-Set-Cookie preserved via header arrays.
  Never logs request bodies (payout_details rule).
- All relative imports under `apps/vendor/netlify/functions/` now carry
  explicit `.js` extensions (144 imports, 44 files). Vercel runs TS functions
  as UNBUNDLED native ESM (no extensionless/directory resolution — the admin
  repo's ERR_UNSUPPORTED_DIR_IMPORT lesson, 2026-07-27); Netlify's esbuild
  resolves `.js` → `.ts` natively, so the Netlify build is unaffected.
  Verified: vite build green; esbuild bundle-check of api/sb.ts + all 43
  functions resolves; runtime smoke test (mock req/res → real handler → pg
  connect attempt) passes.
- `apps/vendor/vercel.json` — framework vite, rewrites (/sb/:name +
  jwks → /api/sb, SPA catch-all), security headers ported verbatim from
  netlify.toml (Airwallex CSP included), api/sb.ts maxDuration 60s / 1024MB,
  region iad1.
- Root `vercel.json` — `git.deploymentEnabled: false`: silences the broken
  repo-root Vercel project `cethosvendorportal` (it built from the repo root,
  where there is no package.json — every deploy errored since PR #332). The
  per-app projects read their own apps/*/vercel.json, so they are unaffected.
  When the recruitment app migrates, create its Vercel project with Root
  Directory `apps/recruitment`.

**Not in this PR (dashboard/DNS, after merge):** Vercel project creation with
Root Directory `apps/vendor`; env vars (DB_HOST/PORT/USER/PASSWORD/NAME or
DATABASE_URL, SUPABASE_URL, SUPABASE_JWT_SECRET, VENDOR_JWT_PRIVATE_KEY,
VENDOR_JWT_PUBLIC_JWK, TRUSTED_DEVICE_DAYS, BREVO_API_KEY/SENDER_EMAIL/
SENDER_NAME, MAILGUN_API_KEY/API_BASE/DOMAIN/FROM_EMAIL/SENDER_EMAIL/
SENDER_NAME, ADMIN_PORTAL_URL, VITE_VENDOR_URL; build-time (mirror Netlify 1:1; VITE_AUTH_BASE NOT needed — /sb is hardcoded relative on non-localhost):
VITE_SENTRY_DSN, VITE_SUPABASE_URL — copy values from the Netlify site
cethos-vendor); attach vendor.cethos.com; DNS flip. Frontend-only change
plus function import specifiers — no DB, no cvp_ tables, no edge functions.

---

## 2026-09-17 — Vercel cutover complete: vendor.cethos.com live, Egypt unblocked

DNS + domain attached; all 43 /sb functions verified e2e on the live domain
(43/43 healthy, incl. live Postgres reads and upstream api.cethos.com relays).
`apps/vendor/netlify.toml` now carries `ignore = "exit 0"` so the vestigial
cethos-vendor Netlify site skips every build; the root netlify.toml
(cethosvendorportal site, join.cethos.com) is untouched and keeps building.
Key env facts recorded in memory/decisions.md: SUPABASE_URL = api.cethos.com
(custom domain, browser-facing storage URLs derive from it), Vercel env
changes need an explicit Redeploy, domain attach is separate from DNS.

---

## 2026-09-28 — Purchase Orders invoicing restored (v2026.9.4)

Vendors could not raise invoices from 17 Sep: the self-billed multi-PO
edge functions from PR #359 were deployed to prod without the matching
screens (PR left as draft), so the old multipart form hit a JSON endpoint.
Shipped the client for the new contract (multi-PO picker, one Cethos
company + one currency per invoice, self-billing acceptance asked once,
no upload), `vendor-get-purchase-orders` now returns the agreement text +
acceptance state, and `vendor-get-invoice-pdf` signs generated PDFs from
the `vendor-invoices` bucket. Edge functions to redeploy:
vendor-get-purchase-orders, vendor-get-invoice-pdf (both --no-verify-jwt).
No DB change. Details + rules in memory/decisions.md.

---

## 2026-09-30 — /sb relay decoded again (v2026.9.5)

`apps/vendor/api/sb.ts` ignored the Netlify `isBase64Encoded` flag, so the
five edge-proxy routes (get-purchase-orders, raise-invoice, get-invoice-pdf,
submit-invoice, upload-cv) returned base64 text to the browser since the
17 Sep Vercel cutover. One-line decode fix; no DB or edge-function change.

---

## 2026-10-19 — Clinician reviewer form: native language + locale (v2026.10.0)

Clinician onboarding never captured a native language, so approved clinicians
had none on their vendor record (36 of 38 in prod) and the admin Find Vendors
dialog could neither show nor match on it. `clinicianReviewerSchema` now has
`clinicianNativeLanguage` (languages.id, required) and `clinicianNativeLocale`
(optional variant such as de-AT); `Apply.tsx` adds two SearchableSelects under
Review Profile, the locale list derived from the chosen base language. Admin
side (same session): `cvp-submit-application` validates + stores them in
`cvp_applications.clinician_profile.nativeLanguage/nativeLocale`,
`cvp-approve-application` resolves (locale ?? base) to one uppercase code on
`vendors.native_languages`. No DB change in this repo.

## 2026-10-23 — Bug-report batch (vendor v2026.10.2)

- get-job-detail: step_deliveries.file_paths entries parsed (JSON or plain) by
  _lib/storage.parseDeliveryEntry — explicit bucket wins; workflows/* and
  */certified/* → quote-files; everything else → vendor-deliveries (verified
  against storage.objects). Delivered files show original_filename.
- get-job-detail: source_files now also carries the previous step
  (approval_depends_on_step ?? step_number-1) latest delivery + the step own
  source_file_paths, as source="previous_step".
- Profile photo: new vendors.profile_photo_url (migration
  20261023120000_vendors_profile_photo_url, backfilled 51 vendors from
  vendor-profile-photos storage). vendor-upload-photo writes both tables and
  500s if neither row updated; get-profile COALESCEs.
- OTP inputs normalise Arabic-Indic / Persian digits (src/utils/digits.ts).
- Raise invoice button only disabled while submitting.
- CSP: worker-src self blob: (vercel.json + netlify.toml).
- cvp-request-test: reuse existing cvp_test_combinations row (port of admin
  aeb2f6d6); G2 ignores pending domain rows whose combination is rejected or
  whose latest test token expired unsubmitted. Edge functions not yet deployed.

---

*End of CVP-PROGRESS-LOG.md*

### 2026-12-15 — Profile auto-save (vendor v2026.12.0)
- My Profile: select/currency fields save on pick, text fields save on blur, "Saved" confirmation. My Rates currency note links to My Profile. Fixes bug reports about currency/VAT not saving.

### 2026-12-15 — Narrated lesson videos (vendor v2026.12.1)
- Trainings: new content block type "video" rendered by components/trainings/LessonVideo.tsx (same file as the admin repo's client/pages/admin/trainings/LessonVideo.tsx; keep the two in step). Audio, captions and cue times are written by the admin-side edge function training-narrate into cvp_training_lessons.content_blocks; MP3 files live in the public bucket training-media.
- CSP (apps/vendor netlify.toml + vercel.json): added media-src for the Supabase storage host so the narration can play.

### 2026-12-15 — Presenter window in lesson videos (vendor v2026.12.2)
- LessonVideo.tsx: optional scene field presenter_url (MP4 in the training-media bucket) shown muted bottom right and kept in step with the narration. Same file as the admin repo; keep both in step. Clips are attached from the admin lesson page (edge function training-narrate, action attach_presenter).

### 2026-12-15 — Course questions under each lesson (vendor v2026.12.3)
- components/trainings/LessonQuestions.tsx under each lesson in TrainingDetail; API helpers in api/vendorTrainings.ts call the admin-repo edge function `training-questions` (actions list / ask / feedback / vote, vendor session token). Renders nothing unless cvp_trainings.questions_enabled is true. Tables cvp_training_questions and cvp_training_question_votes (service-role writes only). Shared questions are served without author details and only after staff approval.

### 2026-12-21 — Agency application billing currency (recruitment v2026.12.0)
- components/AgencyForm.tsx: required "Billing currency" select (RATE_CURRENCIES, no default) under Business Information; `rateCurrency` added to agencyBusinessSchema in lib/schemas.ts. cvp-submit-application (admin repo) has rejected agency payloads without it since v2026.7.171, so no agency application could be submitted from 19 Jul to 21 Dec 2026.

### 2026-12-29 — CV upload from phones on /onboarding (vendor v2026.12.10)
- hooks/useOnboardingGate.ts: `refresh()` no longer sets `loading`; only the first load (or a new session) does. The visibility re-check on OnboardingPage used to swap the page for a spinner when a phone's file picker closed, which removed the file input before its change event, so the CV was dropped without a request or an error (bug reports c30f7efc, probably 42bcd33d). No server change.

### 2026-12-30 — Application forms keep answers after a reload (recruitment v2026.12.2)
- lib/applicationDraft.ts + hooks/useFormDraft.ts: /apply, /clinicians and /apply/agency save a draft in localStorage and restore it on load. Expires 2 hours after the last change, deleted on submit or "Clear my answers". Files, consents, signatures, licence numbers and tax ID are never stored (NEVER_STORED). New sensitive form fields must be added to that list.

### 2026-12-30 — Message when the CV upload fails (recruitment v2026.12.3)
- Apply.tsx and AgencyForm.tsx: a failed CV / company profile upload stopped the submit without any message. The form now says the application was not sent and what to do.

### 2026-12-30 — Language lists in alphabetical order (vendor v2026.12.11)
- data/languages.ts: the 2026-07-03 additions (Haitian Creole, Kinyarwanda, Tigrinya and others) were shown after Zulu. `LANGUAGES` is now sorted by group on export; the same 189 codes, nothing added or removed.

### 2026-12-30 — Payment step in the dashboard checklist (vendor v2026.12.12)
- netlify/functions/get-profile.ts: the payment step also counts a saved Airwallex or PayPal account in vendor_payout_details (existence only). PR 386 changed only the edge function vendor-get-profile, which the live portal does not call.

### 2026-12-30 — Payment step opens the Airwallex form (vendor v2026.12.13)
- VendorDashboard.tsx: an open "Add payment information" step links to /payment.
- PaymentInfo.tsx, AirwallexEmbeddedBank.tsx: the older bank options are never offered (before, they showed until the Airwallex check had answered, and stayed if it failed); saved older bank fields are read-only; a message shows when the Airwallex form cannot load.
- netlify/functions/get-profile.ts: the step is done with a saved payout account, PayPal or cheque, not with bank details from the older fields. update-payment-info.ts refuses a switch to the older bank methods.

### 2026-12-30 — Six African languages in the vendor profile lists (vendor v2026.12.17)
- data/languages.ts: Twi, Ga, Nankam, Dholuo, Kasem, Farefare, with the codes of the `languages` table.

### 2027-01-02 — Signing on the PDF (vendor v2027.1.1, recruitment v2027.1.2)
- NDAPage (`/nda`, `/gvsa`): "Read and sign" calls sign-nda `action: "start"`, which adds a row to `nda_signing_links` (token hash only, 24 hours, `origin` = how the vendor signed in, where to go back) and opens portal.cethos.com/nda/…. That page saves the signature for this vendor and leads back with `?signed=1`.
- NdaGate and ClinicianNdaSign: the same, through `cvp-applicant-sign-nda` and `clinician-nda-token` (`action: "start"`, admin repo).
- The earlier form stays as the fallback on all three pages.
