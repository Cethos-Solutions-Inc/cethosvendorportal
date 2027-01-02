// Release notes — SINGLE SOURCE OF TRUTH for the vendor portal version.
//
// Add a new entry to the TOP of RELEASE_NOTES on every release. The version of
// the most recent entry is what the app reports everywhere (footer badge, the
// About page, and the "What's new" modal). Keep entries factual and plain — this
// history is shown to auditors as the software change record.
//
// Versioning is CalVer: YEAR.MONTH.PATCH (e.g. 2026.6.0 = first June 2026 build,
// 2026.6.1 = a later patch in the same month). Each Cethos surface (admin,
// vendor, recruitment) is deployed independently and keeps its own release
// notes, but they share this versioning scheme.

export interface ReleaseNote {
  /** CalVer string, e.g. "2026.6.0". */
  version: string;
  /** Release date, ISO yyyy-mm-dd. */
  date: string;
  /** One-line plain-English summary of the release. */
  summary: string;
  /** Bullet list of notable changes, in plain language. */
  changes: string[];
}

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: "2027.1.2",
    date: "2027-01-02",
    summary: "Welcome page: no code is mentioned for agreements.",
    changes: [
      "The steps for the NDA and the service agreement no longer mention a verification code. None is needed.",
    ],
  },
  {
    version: "2027.1.1",
    date: "2027-01-02",
    summary: "Agreements are signed on the document itself.",
    changes: [
      "NDA and service agreement: \"Read and sign\" opens the PDF. The vendor checks the details, places a signature and initials, and finishes. Then the page leads back to the portal.",
      "The form on the page stays available for when the signing page does not open.",
    ],
  },
  {
    version: "2027.1.0",
    date: "2027-01-01",
    summary: "Agreements are signed without a code.",
    changes: [
      "NDA, service agreement and onboarding package: no email or text code is asked when signing. The sign-in to the portal identifies the vendor.",
      "The page shows the details from the profile or application. The vendor can correct them for the agreement. The profile does not change.",
      "The signed PDF is emailed to the vendor and can be downloaded from the page. It has an audit page.",
      "Staff who view the portal as a vendor cannot sign for that vendor.",
    ],
  },
  {
    version: "2026.12.17",
    date: "2027-01-01",
    summary: "NDA codes are sent with one click, and more languages can be chosen on your profile.",
    changes: [
      "NDA and onboarding agreements: \"Email me a code\" and \"Text me a code\" now send the code at once. Before, a second button, \"Send code\", had to be clicked.",
      "Added to the lists for language pairs and native language: Twi (Akan), Ga (Ghana), Ewe (Ghana), Nankam (Nankani), Farefare, Kasem, Dholuo (Luo), Setswana and Cebuano.",
      "Also added: Kurdish (Sorani), Kurdish (Badini), Chinese (Cantonese) and Spanish (Latin America).",
      "These languages were on the application form but not on the profile.",
    ],
  },
  {
    version: "2026.12.16",
    date: "2026-12-31",
    summary: "Buttons are visible again in older browsers.",
    changes: [
      "In browsers from before 2023, such as Chrome 109, buttons like \"Verify code\" had white text on white. They now have their colour.",
    ],
  },
  {
    version: "2026.12.15",
    date: "2026-12-31",
    summary: "The Enter key works on the code pages.",
    changes: [
      "After you type the 6-digit code, you can press Enter or click the button. Before, Enter did nothing. This applies to sign-in, account activation and signing agreements.",
      "When your phone fills in the whole sign-in code at once, all 6 boxes are now filled.",
      "Years of experience: the page now tells you to enter whole years. Before, a value such as 1.5 gave an error without a reason.",
    ],
  },
  {
    version: "2026.12.13",
    date: "2026-12-30",
    summary: "\"Add payment information\" opens the bank details form.",
    changes: [
      "The step in the dashboard checklist is now a link to the Payment page, where you add your bank details in the Airwallex form.",
      "Bank details typed into the older fields can't be used to pay you. If you have only those, the step is open again: add your bank details in the Airwallex form.",
      "The older bank fields can be read but no longer changed. PayPal and cheque work as before.",
    ],
  },
  {
    version: "2026.12.12",
    date: "2026-12-30",
    summary: "The dashboard checklist counts bank details saved in the Airwallex form.",
    changes: [
      "\"Add payment information\" stayed open after the bank details were saved. It is now marked as done. You do not need to enter your details again.",
    ],
  },
  {
    version: "2026.12.11",
    date: "2026-12-30",
    summary: "The language lists in your profile are in alphabetical order.",
    changes: [
      "Some languages, such as Haitian Creole, Kinyarwanda and Tigrinya, were at the end of the list, after Zulu. Every language is now in its alphabetical place.",
    ],
  },
  {
    version: "2026.12.10",
    date: "2026-12-29",
    summary: "Uploading your CV from a phone works on the activation page.",
    changes: [
      "On some phones, choosing a CV on the \"activate your profile\" page did nothing: the file was not sent and no message appeared. The chosen file is now uploaded.",
    ],
  },
  {
    version: "2026.12.9",
    date: "2026-12-23",
    summary: "You can save your phone number even when our text messages can't reach it.",
    changes: [
      "In some countries our text messages can't be delivered, so the phone number could not be saved. It is now saved and marked \"Not verified\".",
      "For these numbers, sign-in and signing codes are sent by email only.",
    ],
  },
  {
    version: "2026.12.8",
    date: "2026-12-22",
    summary: "Acholi can now be chosen as a language on your profile.",
    changes: ["Added Acholi to the language list used on the profile page."],
  },
  {
    version: "2026.12.7",
    date: "2026-12-22",
    summary:
      "Every country can now be chosen on your profile.",
    changes: [
      "The Country list on the profile page was missing many countries, including Uganda, Tanzania and Rwanda. It now lists every country.",
    ],
  },
  {
    version: "2026.12.6",
    date: "2026-12-22",
    summary:
      "Uploaded CVs and invoice files are saved exactly as sent, so they open again.",
    changes: [
      "CVs uploaded in the vendor portal since the September hosting change were saved damaged and could not be opened. New uploads are now saved unchanged.",
      "The same correction covers a file attached when submitting an invoice.",
    ],
  },
  {
    version: "2026.12.5",
    date: "2026-12-20",
    summary:
      "Lessons can show a recorded video file, played in the browser's own player with full screen.",
    changes: [
      "A lesson can now show one video file with play, seek, speed and full screen.",
      "A video can carry subtitle files, one for each language.",
    ],
  },
  {
    version: "2026.12.4",
    date: "2026-12-15",
    summary:
      "Lesson videos can show example documents with numbered highlights.",
    changes: [
      "Lesson videos can now show one or two example documents side by side (for example the original and the translation), with numbered boxes that light up as the narrator reaches each point.",
      "Example documents stay in private storage and are shown through short-lived links.",
    ],
  },
  {
    version: "2026.12.3",
    date: "2026-12-15",
    summary:
      "Learners can ask questions under each lesson and choose to share them with other learners.",
    changes: [
      "New: a \"Questions about this lesson\" section under each lesson, for courses where questions are switched on.",
      "The course tutor (AI) answers from the course material; the Cethos team replies when it cannot, here and by email.",
      "A learner can tick a box to let other learners see a question and its answer. Shared questions never show who asked and appear only after the team approves them.",
      "\"I had this question too\" on questions from other learners.",
    ],
  },
  {
    version: "2026.12.2",
    date: "2026-12-15",
    summary:
      "Narrated lesson videos can show a presenter in the bottom right corner.",
    changes: [
      "New: when a scene of a lesson video has a presenter clip, the presenter appears in the bottom right corner, in step with the narration.",
      "Scenes without a clip look and play exactly as before.",
    ],
  },
  {
    version: "2026.12.1",
    date: "2026-12-15",
    summary:
      "Training lessons can now include a narrated video with slides, captions and a transcript.",
    changes: [
      "New: lessons that have a narrated video show it at the top of the lesson. You can play, pause, replay, jump to any point, change the speed and turn captions on or off.",
      "A \"Show transcript\" link under the video opens the full narration text; clicking a line jumps the video to that point.",
      "The written lesson stays below the video, so you can still read it at your own pace.",
    ],
  },
  {
    version: "2026.12.0",
    date: "2026-12-15",
    summary:
      "Profile changes now save on their own: picking a currency or country saves it straight away, and typed fields save when you move to the next field.",
    changes: [
      "Fixed: changes to your payment currency, country and other drop-down fields on My Profile were lost unless you clicked the small tick. They now save as soon as you pick a value.",
      "Fixed: text fields such as Tax ID / VAT number and Years of professional experience now save when you leave the field, not only when you click the tick or press Enter. Pressing Escape or clicking the cross still cancels the change.",
      "A short \"Saved\" note now appears next to a field once it has been saved.",
      "On My Rates, the currency note is now a link to My Profile, where the currency is changed.",
    ],
  },
  {
    version: "2026.11.1",
    date: "2026-11-17",
    summary:
      "Links to a portal page now open that page after you sign in, instead of the dashboard.",
    changes: [
      "Fixed: if you open a link to a portal page while signed out (for example a link to an agreement in an email), you are taken to that page once you sign in. Before, you landed on the dashboard and had to find the page again.",
      "Your first sign-in still starts with the welcome page.",
    ],
  },
  {
    version: "2026.11.0",
    date: "2026-11-16",
    summary:
      "One invoice now covers one client: purchase orders carry a client label, and only purchase orders for the same client can go on the same invoice.",
    changes: [
      "Each purchase order shows a client label such as \"Client 7K3Q\". Purchase orders for the same client always carry the same label.",
      "One invoice covers one client, one Cethos company and one currency. Once you tick a purchase order, purchase orders for a different client are greyed out with the reason shown.",
      "If purchase orders for different clients are sent on one invoice, the invoice is refused with a message naming the client labels. Raise one invoice per client.",
      "Select all ready now selects only the purchase orders for the same client.",
    ],
  },
  {
    version: "2026.10.2",
    date: "2026-10-23",
    summary:
      "Bug fixes: earlier deliveries download again, a job now shows the file handed on from the step before it, profile photos stay saved, OTP boxes accept Arabic and Persian digits, and Raise invoice tells you what is missing.",
    changes: [
      "Fixed: downloading a file you delivered earlier on a job showed an error instead of the file. Delivered files now download from the right place and show their original file names.",
      "Fixed: a job that follows another step (for example a review after translation) showed no source file. The file delivered by the previous step now appears under Files from Previous Step.",
      "Fixed: for some vendors an uploaded profile photo disappeared after reloading the page. Photos are now saved against your vendor account, and photos uploaded earlier have been restored. If a photo cannot be saved, you now see an error instead of a false success.",
      "Fixed: digits typed on an Arabic, Persian or Urdu keyboard were silently removed from verification-code boxes (NDA signing, onboarding, profile and sign-in). They are now converted to 0-9.",
      "Raise invoice is no longer greyed out before you fill it in. Clicking it tells you what is still needed: your invoice number or accepting the self-billing agreement.",
      "Requesting a test for an additional domain no longer fails with a database error when a test for that domain existed before, and an old test that was rejected or expired no longer counts as a pending request.",
      "Removed a browser security warning that appeared when the page started a background worker.",
    ],
  },
  {
    version: "2026.10.1",
    date: "2026-10-06",
    summary:
      "Purchase Orders: a rejected-invoice notice no longer tells you to tick a purchase order that Cethos has not signed off yet.",
    changes: [
      "Fixed: when an earlier invoice had been rejected and the purchase order was still Awaiting Cethos sign-off, the notice said to tick the purchase order to raise a corrected invoice, but the box could not be ticked. The notice now says there is nothing to do until the purchase order shows Ready to invoice.",
      "The Awaiting Cethos sign-off label now says there is nothing for you to do yet. Cethos signs off the amount internally; you cannot invoice until it does.",
    ],
  },
  {
    version: "2026.10.0",
    date: "2026-10-06",
    summary:
      "Fixed: a purchase order whose work was already invoiced under the older per-task invoice could be invoiced a second time. Purchase Orders now shows those as Already invoiced, and Raise invoice refuses them.",
    changes: [
      "Fixed: invoices raised before purchase orders existed (May–June 2026) were not counted when the Purchase Orders page decided whether a PO was still open, so the same task could be billed twice — once on the old invoice and again against the PO. The page and the raise step now check the task itself, not only the purchase order.",
      "A purchase order already covered by one of those earlier invoices shows Already invoiced with that invoice's number. Trying to raise it anyway is refused with the invoice number and who to contact.",
      "The 13 duplicate invoices this had already produced were cancelled on 6 October; the purchase-order invoice is the one that stands in each case.",
    ],
  },
  {
    version: "2026.9.5",
    date: "2026-09-30",
    summary:
      "Fixed: Purchase Orders, Raise invoice and invoice PDF downloads failed with 'Couldn't reach the server' for everyone since 17 September — the portal's server-side relay was returning responses in an encoded form the page could not read.",
    changes: [
      "Fixed: since the portal moved hosts on 17 September, the same-origin relay that carries Purchase Orders, Raise invoice, invoice PDF downloads and CV uploads passed the reply through without decoding it, so the page could not read it and showed 'Couldn't reach the server. This is usually a network or VPN issue'. The relay now decodes replies exactly as before the move.",
      "This also means yesterday's generated-invoice flow (2026.9.4) is now actually reachable from the Purchase Orders page.",
    ],
  },
  {
    version: "2026.9.4",
    date: "2026-09-28",
    summary:
      "Fixed: raising an invoice from Purchase Orders had been failing since 17 September. The page now uses the generated-invoice flow — tick the purchase orders, enter your invoice number, and Cethos writes the invoice.",
    changes: [
      "Fixed: from 17 September the Purchase Orders page still asked for an invoice document and sent it in the old format, while the invoicing service had already moved to the generated-invoice flow — so every submission failed. The page now matches the service: tick the purchase orders you are billing, add your own invoice number and date, confirm whether you charge tax, and submit. Nothing to upload.",
      "Several purchase orders for the same Cethos company and currency can go on one invoice. The page tells you when a purchase order has to go on its own invoice.",
      "Each purchase order now shows the Cethos company it belongs to, the project or order reference, the delivery date, and whether it is ready to invoice — or why not yet.",
      "The first time you raise a generated invoice you are shown the short self-billing agreement and asked to accept it. We ask once.",
      "Fixed: downloading a generated invoice PDF from the Invoices page could fail with 'Failed to generate download URL' because it was looked up in the wrong storage location.",
    ],
  },
  {
    version: "2026.9.3",
    date: "2026-09-17",
    summary:
      "One invoice can now cover several purchase orders, and you no longer have to create or upload an invoice document — we write it for you.",
    changes: [
      "You can bill several purchase orders on a single invoice instead of raising one per PO. Choose the purchase orders, add your own invoice number, and we produce the invoice.",
      "No more uploading. Cethos generates your invoice PDF from the purchase orders themselves, so the amounts, references and billing details are always right. You can download it from your Invoices page at any time.",
      "Nothing waits for approval any more. The work on a purchase order is already signed off before you can bill it, so your invoice goes straight to our accounts team with a payment due date.",
      "Your Purchase Orders page now shows which Cethos company each PO belongs to, and whether it is ready to invoice. One invoice covers one company and one currency; work for the other company goes on its own invoice.",
      "The first time you raise an invoice this way you are asked to accept a short self-billing agreement, which lets Cethos issue invoices in your name. We ask once.",
    ],
  },
  {
    version: "2026.9.2",
    date: "2026-09-15",
    summary:
      "Invoice submission is more reliable on all networks, and the Invoices page now explains where to raise an invoice.",
    changes: [
      "Fixed: the Purchase Orders page and the Raise/Submit invoice actions used a connection path that does not work from every vendor's network or region, so some vendors could not load their purchase orders or submit invoices. These requests now use the same reliable same-origin path as the rest of the portal.",
      "The Invoices page's empty state now explains how to bill: open Purchase Orders and use Raise invoice on the purchase order (it previously said invoices would 'appear after completed jobs', which suggested waiting).",
      "Viewing an invoice PDF uses the same reliable path now.",
    ],
  },
  {
    version: "2026.9.1",
    date: "2026-09-11",
    summary:
      "Delivered files now reach Cethos's internal file archive immediately on submission (backend fix — no change to how you deliver).",
    changes: [
      "Fixed: files submitted through Deliver Files only reached Cethos's internal archive on an hourly schedule because the immediate sync pointed at a retired function. Deliveries now sync to the job's archive folder right away.",
    ],
  },
  {
    version: "2026.9.0",
    date: "2026-09-04",
    summary:
      "Quality self-check at delivery: jobs with an applicable QA checklist now require a pre-delivery self-check before files can be submitted.",
    changes: [
      "Added: when a job's client and service have a quality checklist (starting with cognitive debriefing reports), the Deliver Files window shows a self-check — each point is answered Pass / Fail / N-A against your delivery, with a short reason required for N/A.",
      "Added: the delivery button stays disabled until every self-check point is answered. A Fail does not block your delivery — it flags the point for the Cethos reviewer, and you can explain it in the delivery notes.",
      "Added: your self-check answers are stored with the job and shown to the Cethos reviewer beside their own independent checklist at the review step.",
      "Note: the self-check is a declaration; final release still requires Cethos's independent quality review.",
    ],
  },
  {
    version: "2026.8.5",
    date: "2026-08-26",
    summary:
      "Trainings can now include real portal screenshots inside each lesson step.",
    changes: [
      "Added: lessons in the Trainings section can show annotated screenshots of the portal inline, with a tap-to-enlarge view — used first by the new \"Submitting Invoices Through the Vendor Portal\" training.",
    ],
  },
  {
    version: "2026.8.4",
    date: "2026-08-11",
    summary:
      "Bank Transfer is now available to every vendor, and it replaces the manual bank and wire fields.",
    changes: [
      "Changed: the secure \"Bank Transfer\" form is no longer limited to a small group — every vendor now sees it on this page. Your details are checked with your bank as you type, and are held securely by our payments provider rather than as text on a form.",
      "Changed: \"Direct Deposit / Bank Transfer\" and \"Wire Transfer\" are no longer offered as manual options once the secure form is available. If one of them is still saved against your account, it stays selected and a note asks you to re-enter your details in the secure form above.",
      "Why it matters: details typed into the old fields could not actually be used to pay you — they had to be re-keyed by our team first. The secure form also sends by the free local route in your country (for example ACH in the US, SEPA in Europe) instead of by wire, which carries a fee.",
    ],
  },
  {
    version: "2026.8.3",
    date: "2026-08-05",
    summary:
      "The secure bank-details form is now simply called \"Bank Transfer\" — pilot vendors use it as their only bank-transfer path.",
    changes: [
      "Renamed: the \"Bank details via Airwallex\" section on the Payment page is now \"Bank Transfer\" (powered by Airwallex).",
      "Changed: for vendors with the secure form, the manual \"Direct Deposit / Bank Transfer\" payment-method option is hidden — bank transfers go through the secure form only. It remains selectable if it's already the saved method, and unchanged for all other vendors.",
    ],
  },
  {
    version: "2026.8.2",
    date: "2026-08-04",
    summary:
      "Pilot: enter bank details directly into Airwallex's secure embedded form (selected vendors).",
    changes: [
      "Added: a \"Bank details via Airwallex\" section on the Payment page for pilot vendors. Details are typed straight into Airwallex's own secure form with live per-country validation; Cethos stores only the resulting payout record and shows a masked summary.",
    ],
  },
  {
    version: "2026.8.1",
    date: "2026-08-04",
    summary:
      "Invoice dates and due dates now display on the correct calendar day.",
    changes: [
      "Fixed: invoice dates and the new due dates could display one day early (e.g. a due date of Aug 14 showed as Aug 13) because date-only values were parsed as UTC midnight. They now render as the actual calendar date.",
    ],
  },
  {
    version: "2026.8.0",
    date: "2026-08-04",
    summary:
      "Invoices now show a payment due date, calculated from your agreed payment terms.",
    changes: [
      "When you raise or submit an invoice, its due date is set automatically as the invoice date plus your NET payment terms (Cethos default: 45 days; custom terms as agreed with Cethos).",
      "The invoice list has a new Due column, and the invoice detail page shows the due date.",
      "Existing submitted invoices that were missing a due date have been backfilled using the same rule.",
    ],
  },
  {
    version: "2026.7.22",
    date: "2026-07-20",
    summary:
      "You can now upload audio recordings when delivering files — useful for cognitive-debriefing interviews.",
    changes: [
      "The Deliver Files window now accepts audio formats: .m4a, .mp3, .wav, and .amr, alongside the document and CAT formats already supported.",
      "Audio files can be up to 300 MB each (other files stay at 100 MB), so full interview recordings can be delivered directly through the portal.",
    ],
  },
  {
    version: "2026.7.21",
    date: "2026-07-18",
    summary:
      "Counter-offers are only accepted instantly when they fall inside the limits the project manager set.",
    changes: [
      "Fixed a case where a counter-offer could be accepted automatically even when the project manager hadn't set any acceptable-terms limits. Now, unless your counter fits within limits the PM explicitly set, it's sent to the PM for review before anything is agreed.",
    ],
  },
  {
    version: "2026.7.20",
    date: "2026-07-16",
    summary:
      "Fixed \"Text me the code instead\" — it was failing to send. If a text still can't go out, we now email your code automatically instead of leaving you stuck.",
    changes: [
      "Sign-in codes by text were failing with a set-up error on our side. Texts now send correctly.",
      "If a text can't be sent for any reason, we send the same code to your email instead and tell you we've done so — asking for a text can no longer leave you unable to sign in.",
      "Same fix applies to the text option when verifying your phone for NDA signing.",
    ],
  },
  {
    version: "2026.7.19",
    date: "2026-07-16",
    summary:
      "You can now mark a session as in progress when you start it, and let the people still waiting know once your group is full.",
    changes: [
      "New 'Start session' button on each session: use it when you begin, after your roll call. The session then shows an 'In progress' badge so you and Cethos can both see it's under way. If you press it by mistake, 'Not started' puts it back.",
      "'Mark complete & rate' is unchanged — that stays your last step at the end of the session, where you tick who attended and rate them.",
      "New 'Notify — session full' button: once your group is settled, you can tell everyone still listed as interested that the session has filled and that Cethos will contact them for the next one. It's your choice — nothing is sent automatically.",
      "That notice is sent by Cethos in the participant's own language where known, so you never see their email address, and anyone already told is skipped if you press it again.",
    ],
  },
  {
    version: "2026.7.18",
    date: "2026-07-16",
    summary:
      "You can now set a password and sign in without a one-time code every time. On your personal devices, choose “Remember this browser” to skip the code for 30 days.",
    changes: [
      "New: set a password from Profile → Security. Once set, you sign in with your email and password, and you're only asked for a one-time code on a new browser or about once a month.",
      "“Remember this browser” on the code screen keeps that device signed in without a code for 30 days — only use it on your own devices.",
      "Manage remembered browsers in Profile → Security, and sign out of any one (or all at once). Changing your password signs out every remembered browser.",
      "Forgot your password? Use “Email me a one-time code instead”, then set a new one.",
    ],
  },
  {
    version: "2026.7.17",
    date: "2026-07-16",
    summary:
      "You can now get your sign-in code by text message. If the email doesn't arrive, choose \"Text me the code instead\" to receive the same code by SMS on the phone number we have on file.",
    changes: [
      "On the code-entry step, if we have a mobile number on your file you'll see a \"Text me the code instead\" option that sends the same 6-digit code by SMS.",
      "You can switch back to email at any time, and \"Resend code\" uses whichever channel you last chose.",
      "Entering the code and signing in works exactly the same, no matter how the code was delivered.",
    ],
  },
  {
    version: "2026.7.16",
    date: "2026-07-16",
    summary:
      "You can now finalise your own group from My Interviews — confirm the people who tell you they'll attend, and take off anyone who can't.",
    changes: [
      "New 'Manage group' button on each session: Confirm an interested candidate into a seat, or Remove someone who can't make it.",
      "Confirming sends the participant their joining details automatically — you no longer need to ask Cethos to do it.",
      "Removing a confirmed participant frees their seat, and Cethos offers it to a standby or the next person waitlisted, without you having to chase it.",
      "The panel shows how many seats the session has and how many are free, so you can see at a glance whether there's room.",
      "If the session is already full, Confirm tells you so rather than failing quietly — ask Cethos to raise the capacity.",
      "Removals ask you to confirm first, and can't be undone. Only Cethos can put someone back.",
      "Confirm and Remove are kept in their own panel, away from the Call buttons, so a stray click can't drop a participant.",
    ],
  },
  {
    version: "2026.7.15",
    date: "2026-07-15",
    summary:
      "My Interviews now shows everyone you might need to reach for a session — not just the confirmed participants, but the interested candidates and the waitlist too — and you can email, call, SMS or WhatsApp any of them.",
    changes: [
      "Sessions where nobody is confirmed yet now appear on this page. Previously they were hidden, even though those are usually the ones that need chasing.",
      "Each session lists three groups: confirmed participants, interested candidates (registered, waiting on Cethos to confirm), and the study waitlist.",
      "Email, Call, SMS and WhatsApp all reach any of the three groups — everything stays blinded, so you never see their contact details and they never see yours.",
      "'Message participants' is now simply 'Email'. Confirmed participants are pre-selected; tick the others only if you mean to contact them.",
      "Emails to people Cethos hasn't confirmed don't mention a session time, so nobody is told they have a seat they haven't been given.",
      "Interview documents can still only be attached for confirmed participants.",
      "'Mark complete & rate' appears once someone is confirmed — only confirmed participants can be marked attended and rated.",
      "Spanish, Slovak and Dutch participants now receive your relayed emails in their own language instead of English.",
    ],
  },
  {
    version: "2026.7.14",
    date: "2026-07-13",
    summary:
      "You can now text or WhatsApp your interview participants too, not just call them — all from the My Interviews page, and still without either side seeing the other's number.",
    changes: [
      "The 'Call' button is now 'Call / text': choose Call, SMS, or WhatsApp for each participant or waitlister.",
      "SMS and WhatsApp go out from the Cethos Research Panel number — the participant never sees your number, and replies come back to Cethos (not routed to you yet).",
      "Only the channels Cethos has set up are shown, so you won't see an option that can't send.",
      "Clearer errors: if a call or text can't go out because of a set-up problem on the Cethos side, it now says so instead of blaming your number.",
      "Standard call/messaging rates may apply.",
    ],
  },
  {
    version: "2026.7.13",
    date: "2026-07-13",
    summary:
      "Interview moderators can now call their participants from the My Interviews page — Cethos rings you first, then connects the participant, and neither side sees the other's number.",
    changes: [
      "New 'Call' button on each session, next to 'Message participants'.",
      "Enter the number to reach you on — we call you first, then bridge in the participant. You never see their number and they never see yours; they see the Cethos Research Panel line.",
      "Your callback number is remembered and prefilled for next time.",
      "If someone is a no-show, the study's waitlist is shown so you can call those participants to check availability.",
      "International call rates may apply.",
    ],
  },
  {
    version: "2026.7.12",
    date: "2026-07-10",
    summary:
      "If Cethos can't accept an invoice you submitted, the purchase order reopens so you can send a corrected one — with a note explaining what to fix.",
    changes: [
      "When an invoice is not accepted, its purchase order becomes available to invoice again instead of staying locked.",
      "The reopened purchase order shows why the previous invoice wasn't accepted, and you'll also receive an email with the reason and any notes.",
      "Please attach a proper invoice document (not a copy of the purchase order) when re-submitting.",
    ],
  },
  {
    version: "2026.7.11",
    date: "2026-07-10",
    summary:
      "You can now enter your years of professional experience directly on your Profile page — no need to wait for a document-request link from Cethos.",
    changes: [
      "Profile page: added a 'Years of Professional Experience' field (0–80) next to Native Language(s), so this ISO 17100 checklist item can be completed self-serve. The existing document-request link still works the same way for evidence uploads.",
    ],
  },
  {
    version: "2026.7.10",
    date: "2026-07-10",
    summary:
      "Fixes from vendor bug reports: requesting a domain test no longer wrongly says 'no active test in the library' when a matching test exists, and CV uploads that fail (e.g. file too large) now explain why instead of doing nothing.",
    changes: [
      "Request a test: the availability check now matches language variants (e.g. English (US) counts as English) and the language-agnostic seed tests, exactly like the test sender does — vendors approved for medical, life sciences, pharmaceutical and other domains were being blocked even though tests existed.",
      "CV upload (onboarding and profile): files over 10 MB are rejected up front with a clear message, and upload-service errors now surface a readable explanation instead of failing silently.",
    ],
  },
  {
    version: "2026.7.9",
    date: "2026-07-10",
    summary:
      "For 1-to-1 interview offers, you now need to propose at least as many session times as the study has participants (one session each).",
    changes: [
      "When you apply for a 1-to-1 study, the form now asks for at least one session time per participant and shows the required number; you can't submit fewer. Focus groups are unchanged (one shared session).",
      "The times list starts with enough empty rows for the required number of sessions, so it's clear how many to add.",
    ],
  },
  {
    version: "2026.7.8",
    date: "2026-07-10",
    summary:
      "New interview offers now pre-fill your saved hourly rate, so you don't have to re-enter it each time (you can still change it per offer).",
    changes: [
      "When a new interview offer arrives, the hourly-rate field is pre-populated with your saved cognitive-debriefing rate — adjust it for that offer if you like.",
    ],
  },
  {
    version: "2026.7.7",
    date: "2026-07-10",
    summary:
      "Your hourly rate is now required when you apply for an interview offer, and it's saved to your profile as your cognitive-debriefing interview rate.",
    changes: [
      "The 'Interview offers' form now requires your hourly rate (with currency) to submit — it's saved to your profile as your cognitive-debriefing interview rate and reused next time.",
      "Wording updated: the submit button now reads 'Apply and Submit times', and accepting an offer is shown as 'Applied'.",
    ],
  },
  {
    version: "2026.7.6",
    date: "2026-07-10",
    summary:
      "When you accept an interview offer and propose your times, you can now include your hourly rate and currency so Cethos sees it alongside your availability.",
    changes: [
      "The 'Interview offers' form has a new optional 'Your hourly rate' field with a currency selector, next to the timezone picker. Enter it once and it's remembered if you add more times later.",
      "Your rate is sent to the Cethos team with your proposed times — it isn't shared with participants.",
    ],
  },
  {
    version: "2026.7.5",
    date: "2026-07-10",
    summary:
      "Interview scheduling is now offer-based: when Cethos needs a moderator they send you an offer, which you accept by proposing your available times — or decline. My Interviews shows your open offers under 'Interview offers'.",
    changes: [
      "New offers arrive with a 'New offer' badge and an expiry note. Add the times that work for you and submit — that accepts the offer. Cethos may be asking a few moderators, so the offer notes that too.",
      "Decline an offer outright if it doesn't suit — Cethos then assigns another moderator; the other candidates are unaffected.",
      "Once you've accepted, the badge shows 'Accepted' and you can keep adding times until Cethos confirms.",
      "Focus groups are flagged as one shared session — offer a few options and Cethos confirms one.",
    ],
  },
  {
    version: "2026.7.4",
    date: "2026-07-09",
    summary:
      "Moderators can now propose their own session times: when Cethos requests availability for a study, it appears on My Interviews with a simple date/time picker in your timezone — approved times become your booked sessions.",
    changes: [
      "New 'Availability requested' section on My Interviews: studies Cethos offered you, with the session length, language, and any note from the team.",
      "Propose up to 10 times per submission in your own timezone (each session's length is fixed by the study); times must be at least 24 hours out and can't overlap your existing sessions or proposals.",
      "Each proposed time shows its review status — awaiting review, approved (session booked in), or not used (with Cethos's note) — and pending ones can be withdrawn.",
      "'I can't take this study' lets you decline the request with an optional reason so Cethos can assign another moderator.",
      "The My Interviews nav item now also appears when you have an open availability request (previously only with booked sessions).",
    ],
  },
  {
    version: "2026.7.3",
    date: "2026-07-09",
    summary:
      "Interview documents on My Interviews: the translated files Cethos shares for a session now appear on the session card with always-fresh download links, and can be attached to participant messages.",
    changes: [
      "Each session card lists the interview's shared documents with download links that are re-issued on every visit (no more expired email links).",
      "The message composer gains 'Attach interview documents' — selected files are delivered to each participant as fresh 7-day secure links alongside your message (a message text is optional when sending files).",
      "Only documents Cethos has shared for the interview can be attached — translated study materials, never source or internal files.",
    ],
  },
  {
    version: "2026.7.2",
    date: "2026-07-08",
    summary:
      "Interview moderators can now message their booked participants before the session — Cethos relays the message by email so no contact details change hands — and the meeting link shows right on the session card.",
    changes: [
      "New 'Message participants' on each upcoming session: write once, pick recipients, and Cethos emails it from the Research Panel address in each participant's language. You never see their contact details; replies go to the Cethos team, who forward them.",
      "Sent messages are listed on the session with delivery counts, and the Cethos team automatically receives a copy of everything relayed.",
      "The session's meeting link now appears on the card with a Join meeting button (previously it only arrived by email).",
    ],
  },
  {
    version: "2026.7.1",
    date: "2026-07-08",
    summary:
      "Interview moderators get a 'My Interviews' console to run their research-panel sessions, mark them complete, and rate each participant.",
    changes: [
      "New 'My Interviews' page (shown to vendors who moderate interviews) lists your assigned sessions.",
      "Mark a session complete, ticking who attended and flagging any no-shows.",
      "Rate each participant and add private notes; completing a session also releases the participants' payment step.",
    ],
  },
  {
    version: "2026.7.0",
    date: "2026-07-05",
    summary:
      "When Cethos requests a review on your delivered work, the job now shows the review notes plus a link to download the marked-up files and submit your corrections.",
    changes: [
      "A new 'Review requested' section appears on a job when Cethos sends back a round of corrections: it shows the reviewer's notes, a 'Download files & comments' button for that round's files, and a 'Submit corrections' button to upload your fixes.",
    ],
  },
  {
    version: "2026.6.9",
    date: "2026-07-04",
    summary:
      "Job details now show Download Files and Submit Files buttons when Cethos has prepared a file package for you.",
    changes: [
      "When a job's files are ready, the job detail view shows a 'Your files' section with a Download Files button (the files to work on) and a Submit Files button (upload your completed work). Your download link stays the same if the package is updated — just refresh.",
    ],
  },
  {
    version: "2026.6.8",
    date: "2026-07-03",
    summary:
      "More languages available when selecting your language pairs.",
    changes: [
      "Added languages that were missing from the language picker (including Sesotho, Scottish Gaelic, Tibetan, Yiddish, Hawaiian and others) so your profile and language pairs match the languages offered on the application form.",
    ],
  },
  {
    version: "2026.6.7",
    date: "2026-07-02",
    summary:
      "The knowledge-check result (your score) now stays on screen after you pass.",
    changes: [
      "After you pass a training's knowledge check, your score and the reviewed answers remain visible instead of disappearing right away.",
    ],
  },
  {
    version: "2026.6.6",
    date: "2026-07-02",
    summary:
      "Trainings can now include a graded knowledge check — pass to complete, retake if needed.",
    changes: [
      "A training assigned to you may now end with a short multiple-choice knowledge check. Work through the lessons, then take the check.",
      "You need to reach the pass mark shown on the check (for most, 80%) to complete the training. If you don't pass, you can review the questions marked as incorrect and retake it as many times as you need.",
      "Your completion and score are recorded only once you pass.",
      "New training added: \"Cognitive Debriefing: Post-CogDeb Analysis & QM Review\" — for linguists who analyse cognitive-debriefing feedback.",
    ],
  },
  {
    version: "2026.6.5",
    date: "2026-07-02",
    summary:
      "More reliable sign-in codes — login and NDA codes now go out through our most deliverable email provider first.",
    changes: [
      "Login and NDA verification codes are now sent through the email provider with the best deliverability first, with an automatic backup provider if it can't reach your mailbox — so codes stop silently going missing.",
      "This fixes cases where sign-in codes were not arriving for some vendors depending on their email provider or region.",
    ],
  },
  {
    version: "2026.6.4",
    date: "2026-06-30",
    summary:
      "New Guides section — watch how-to walkthroughs and open reference documents from Cethos.",
    changes: [
      "Added a 'Guides' page in the sidebar with how-to videos and reference documents Cethos publishes for you.",
      "Videos play inline on the page, grouped by category — no need to leave the portal.",
    ],
  },
  {
    version: "2026.6.3",
    date: "2026-06-30",
    summary:
      "Respond to quality actions (CAPA) Cethos raises to you, with a new Quality Actions page.",
    changes: [
      "Added a 'Quality Actions' page listing corrective actions Cethos has raised to you, with the request, severity, and response due date.",
      "You can acknowledge each action and submit your root cause plus corrective and preventive action, optionally attaching supporting evidence.",
      "If Cethos returns a response for revision, the reason is shown so you can update and resubmit.",
      "Your dashboard now shows a banner when you have quality actions awaiting a response.",
    ],
  },
  {
    version: "2026.6.2",
    date: "2026-06-29",
    summary:
      "Raise an invoice against each purchase order, with a required invoice document and GST.",
    changes: [
      "Added a 'Purchase Orders' page listing the purchase orders Cethos has sent you.",
      "You can raise one invoice per purchase order, attaching your own invoice document (now required) and adding GST/HST at your registered rate.",
      "Once raised, each purchase order shows its invoice status so you can see what has been received.",
    ],
  },
  {
    version: "2026.6.1",
    date: "2026-06-29",
    summary:
      "Fixes a batch of vendor-reported issues across the profile, payment, NDA, onboarding, and test-request screens.",
    changes: [
      "Profile completeness now counts your availability correctly — setting yourself to 'Available' no longer lowered your completion score.",
      "Added a Subject Specializations editor to your profile so you can complete that ISO 17100 step directly (previously there was nowhere to set it).",
      "Re-added profile photo upload — click your avatar on the profile page to add or change your picture.",
      "Payment details (PayPal email, bank details) now load back correctly when you return to the Payment page instead of appearing blank after saving.",
      "Fixed the 'Request test' buttons, which were failing with an error for every domain.",
      "Made the 'Edit' control on profile fields (including preferred currency) clearly visible so it's easy to find and save.",
      "Clarified the NDA signing screen: you verify an emailed or texted code first, which unlocks the name box, and typing your name is your signature.",
      "Uploading your CV during onboarding now marks the step complete immediately, even on slower connections.",
    ],
  },
  {
    version: "2026.6.0",
    date: "2026-06-29",
    summary:
      "First formally versioned release of the Cethos Vendor Portal, with in-app version tracking and release notes.",
    changes: [
      "Introduced a published version number for the vendor portal, visible at the bottom of every page and on the new 'About this Software' screen.",
      "Added an 'About this Software' page describing what the vendor portal does, the current version, the exact build it was made from, and the full history of changes.",
      "Added a 'What's new' notice that appears once after each update so vendors can see what changed.",
    ],
  },
];

/** The current published version of the application. */
export const CURRENT_VERSION = RELEASE_NOTES[0].version;
