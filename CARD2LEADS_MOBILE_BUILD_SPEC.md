# Card2Leads Mobile App — Consolidated Product, Functional, Technical, and Admin-Connected Requirements

**Document purpose:** Single source of truth for building the customer mobile application  
**Audience:** Product, UX/UI, React Native, backend, QA, DevOps, security, support, and operations  
**Platform decision:** Android first, iOS-ready architecture  
**Technology decision:** Expo with React Native and TypeScript  
**Delivery model:** A real store-listed native application in a separate project, using the existing Card2Leads backend and PostgreSQL system of record  
**Prepared on:** 19 August 2026  
**Reference systems reviewed:** Customer web app in F:\EasySave and separate admin application in F:\Card2leadsAdmin

---

## 1. Product goal

The mobile app lets a Card2Leads customer capture business cards quickly at exhibitions, turn them into organised contacts, correct exceptions, add voice context, follow up, export or sync contacts, and manage their account from a phone.

The app must be a mobile-first customer interface. It must not wrap the desktop website and must not expose the internal admin console.

A successful mobile app gives the customer a fast loop:

1. Select an exhibition.
2. Capture the front and optional back of a card.
3. Upload or queue it.
4. See extraction progress.
5. Correct the result when needed.
6. Save and immediately scan the next card.
7. Find, assign, message, export, or sync the saved lead.

---

## 2. Locked product and architecture decisions

- Build a native Android application using Expo, React Native, and TypeScript.
- Keep the mobile app in a separate project/repository from the customer web app and admin UI.
- Reuse the same backend, PostgreSQL database, AI processing, billing records, usage ledger, Google integration, and private file storage.
- The web app continues to work in parallel.
- The separate F:\Card2leadsAdmin application remains an internal staff tool.
- Do not put Dashboard, global Clients, Payments, Activity/Audit, administrator management, or cross-client actions in the customer mobile app.
- Use pay-to-start. A normal client receives no scans until a verified payment or explicit audited admin grant.
- Treat the usage ledger as the balance authority; cached organisation counters must be reconciled.
- Only a successful billable extraction consumes one scan.
- Android is first, but navigation, local data, authentication, and API layers must avoid Android-only assumptions that would block a later iOS release.

---

## 3. System topology

    Customer web app ────────────────┐
                                     │
    Android/iOS customer app ────────┼── Shared backend/API ── PostgreSQL
                                     │                     └── Private files
    Separate staff admin console ────┘

Rules:

- All three interfaces use the same source of truth.
- No mobile-only copy of a client account, plan, scan balance, contact, payment, or Google connection may become authoritative.
- The mobile app calls customer APIs only. It must never call /api/admin/*.
- Administrator changes become visible to the mobile app through normal customer overview/session APIs.
- Mobile actions create the same product events, payment records, ledger entries, contacts, and sync records used by the web and admin applications.
- The backend changes listed later are required. Therefore, “backend unchanged” is not a valid implementation assumption.

---

## 4. What the separate admin review means for mobile

The F:\Card2leadsAdmin project was reviewed directly. Its files match the admin-ui copy in the customer repository. It currently covers admin login, Dashboard, Clients, client detail, client operations, Analytics, Payments, Activity/Audit, and Settings. The JavaScript passes syntax validation.

### 4.1 Admin functions that must affect mobile

- An admin credit or plan grant updates the mobile scan balance.
- Suspension blocks mobile access immediately, including existing device sessions.
- Reactivation restores access after the app refreshes its session/account state.
- Admin Google disconnect removes the mobile connected state without deleting Google-side data.
- Pending deletion blocks access immediately.
- Completed deletion revokes device sessions and removes locally cached private data at the next contact with the server.
- Admin subscription cancellation and payment failures update the mobile plan status.
- Internal admin notes never appear in the mobile app.
- Client-detail viewing and operational changes remain in the admin audit trail, not the customer UI.

### 4.2 Admin-led client onboarding and mobile account claim

Admin-led client onboarding is a rebuild requirement and is not fully implemented in the current admin code.

When implemented:

1. An admin creates a draft client in the Clients panel.
2. The system checks duplicate email, phone, and likely company matches.
3. The admin sends an expiring single-use invitation by email or WhatsApp.
4. If Card2Leads is installed, the invitation should open the mobile account-claim screen through a verified Android App Link.
5. If the app is not installed, the invitation opens a secure web fallback.
6. The customer verifies the email/phone, accepts Terms and Privacy, and creates credentials where needed.
7. The mobile app completes any missing workspace details.
8. The account remains unpaid unless a genuine payment is verified or an authorised admin grant exists.
9. Resend or revoke invalidates older invitation links.
10. The mobile app records invitation claimed, first login, and onboarding completed so the admin funnel updates.

### 4.3 Admin implementation gaps relevant to Prod

These must not be treated as finished merely because labels exist in the admin UI:

- The 30-day pending-deletion flow needs a monitored purge worker.
- The current admin cancellation warning says end-of-period access, while the backend currently requests immediate Razorpay cancellation. One behavior must be approved and implemented consistently.
- The optional credit-adjustment note is not fully persisted as a linked admin note.
- Subscription-table history is not yet the complete source of truth.
- Current customer gating still relies partly on cached usage counters.
- Admin-led client creation, invitations, and claim status require new data and APIs.

---

## 5. Mobile information architecture and visual system

### 5.1 Primary navigation

Use four bottom tabs:

1. **Scan**
2. **Review**
3. **Contacts**
4. **Account**

Requirements:

- The tab bar remains thumb-reachable and respects Android safe areas.
- Review shows a badge for cards requiring attention.
- Do not use a desktop sidebar or horizontally compressed tables.
- Secondary destinations open as stack screens, drawers, or bottom sheets.
- The active exhibition is visible from Scan and easy to change.

### 5.2 Approved colours

| Role | Colour |
|---|---|
| Brand/navigation navy | #1B2942 |
| Primary customer action | #223558 |
| Primary pressed | #1A2A48 |
| Customer accent | #6D4AEC |
| Accent soft | #EEEAFE |
| Upgrade gold | #EDBE13 |
| Gold text | #3A2C05 |
| Main text | #172033 |
| Secondary text | #5A667A |
| Page background | #F4F6FA |
| Surface | #FFFFFF |
| Border | #DFE5EA |
| Success | #137A4B |
| Warning | #946200 |
| Danger | #B42318 |
| Information | #245CC5 |

Gold always uses dark text. Statuses use words/icons as well as colour.

### 5.3 Mobile component rules

- One column by default.
- Minimum touch target: 44 by 44 logical pixels.
- Main action is full width when practical.
- Use contact cards instead of wide tables.
- Use a bottom sheet for filters and compact choices.
- Use a full-screen form for long contact edits.
- Keep destructive actions in a separate Danger section or confirmation.
- Show loading, empty, offline, retrying, success, review-required, and error states for every remote action.
- Support font scaling and 200% zoom-equivalent accessibility without clipping actions.
- Use visible focus semantics for keyboards and switch-access devices.

---

## 6. Authentication, account claim, and onboarding

### 6.1 Sign-in choices

Support:

- WhatsApp OTP.
- Google sign-in.
- Email and password.
- Admin invitation claim.
- Password reset and email verification through secure links.

WhatsApp OTP uses the existing request and verify rules:

- Six-digit code.
- Five-minute expiry.
- Sixty-second resend wait.
- At most five sends per hour per phone.
- At most five incorrect attempts per code.
- Bare Indian ten-digit numbers may default to +91, but the UI must display and store E.164 format.

### 6.2 New customer behavior

- Require Terms and Privacy acceptance.
- Collect full name, company/workspace name, and phone.
- Exhibition is optional during onboarding and may be created on first Scan.
- New normal accounts are pay-to-start.
- Unpaid customers may stage cards locally or in Pending but cannot begin billable AI extraction.
- Demo access exists only for the explicitly configured demo account.

### 6.3 Biometric unlock

Biometrics are a local convenience, not server authentication.

- The server session/refresh token remains the authority.
- Biometrics may unlock locally stored refresh credentials after the first successful login.
- If biometric authentication fails or changes on the device, fall back to full sign-in.
- Suspension, password reset, logout-all, pending deletion, and user disable must still revoke access.
- Do not store a password or OTP for biometric reuse.

### 6.4 Session behavior

- Keep access tokens short lived.
- Use a rotating opaque refresh token tied to a device session.
- Store refresh credentials only in Expo SecureStore or equivalent OS-protected storage.
- Never store refresh tokens in AsyncStorage, logs, analytics, crash reports, or URLs.
- Show the normal login screen after refresh expiry or revocation.
- Logging out revokes the current device session and clears local private data.
- Password reset revokes every existing session for that user.
- The app checks account status on launch, foreground, token refresh, and before sensitive writes.

---

## 7. Scan and upload

### 7.1 Fast camera flow

1. Open a live camera with a business-card frame guide.
2. Show torch and manual shutter.
3. Auto-capture may be added after it proves reliable; a manual shutter must always remain.
4. Preview the front image.
5. Let the customer retake, use it, or add a back image.
6. Attach the selected exhibition/list.
7. Choose **Read now** or **Add to Pending** when applicable.
8. Show an upload/processing card.
9. Offer **Scan next** without waiting for every background result.

### 7.2 Gallery and file import

- Allow one or multiple card images from the device gallery/files.
- Provide front/back pairing before upload.
- Preserve the backend limits: at most 200 cards, 10 MB per front/back file, and 150 MB server batch total.
- The mobile app should use a lower configurable local batch limit when device memory or connection quality requires it.
- Support JPEG, PNG, WebP, and device HEIC/HEIF by converting to a server-supported upload when necessary.

### 7.3 Image preparation

- Correct orientation.
- Resize the longest side to approximately 1,600 pixels unless doing so would enlarge the source.
- Use high-quality JPEG near 88% where appropriate.
- Preserve enough text detail for OCR.
- Never overwrite the original local capture until the prepared upload is validated.
- Remove temporary originals/prepared files after successful upload and the configured recovery window.

### 7.4 Quality and duplicate rules

- Run a real clarity/quality check before paid OCR.
- Low-quality, unsupported, provider-unavailable, or failed extraction becomes non-billable Review work.
- A completely blank extraction must never auto-save as a contact.
- Exact-image checksum duplicates are skipped without OCR and without a charge.
- Front and back make one card/contact.
- Duplicate-image and duplicate-contact decisions remain server-authoritative.

### 7.5 Credit behavior

- Read now is unavailable without paid/admin-granted allowance.
- Pending remains available while unpaid or exhausted.
- A successful billable extraction writes one SCAN_CONSUMED ledger entry.
- Retries caused by transport failure must be idempotent and must not double-charge.
- Queued cards resume after payment, top-up, plan reset, or admin credit grant.
- The app displays used, limit, remaining base scans, top-up balance, plan state, and expiry/renewal.

---

## 8. Processing queue and offline capture

### 8.1 Local queue states

Every local card has one visible state:

- Draft.
- Waiting for connection.
- Waiting for payment/credits.
- Uploading front.
- Uploading back.
- Uploaded.
- Queued on server.
- Extracting.
- Needs review.
- Saved.
- Duplicate skipped.
- Failed with retry.
- Deleted.

### 8.2 Reliability

- Give every local upload an idempotency key.
- Persist the queue across app restarts and device reboots.
- Retry with exponential backoff and jitter.
- Do not run parallel uploads beyond a configurable safe limit.
- Pause heavy work on low battery/data-saver when the OS requests it.
- Show progress and a manual Retry action.
- Never claim “synced” until the backend confirms.
- Reconcile local state with /api/cards after reconnecting.
- Handle the app being killed during upload without creating duplicate cards.

### 8.3 Offline scope

Offline mode supports:

- Camera capture.
- Front/back pairing.
- Exhibition choice from cached lists.
- Local Pending queue.
- Read-only access to a deliberately limited cached contact subset if secure local storage is approved.

Offline mode does not promise:

- AI extraction.
- Duplicate resolution.
- Billing.
- Google sync.
- WhatsApp OTP.
- Voice transcription.
- Authoritative contact edits.

The app clearly says which actions need internet.

---

## 9. Review and duplicate handling

### 9.1 Review list

- Show queued, extracting, ready, and requires-review counts.
- Sort actionable review items before completed background items.
- Show thumbnail, event, time, reason, and key extracted identity.
- Allow swipe/overflow actions only when labels and confirmations remain accessible.

### 9.2 Review form

Put common fields first:

- Name.
- Company.
- Designation.
- Mobile.
- Email.

Secondary sections include phones, online details, address, native-script fields, event metadata, notes, follow-up details, assignee, confidence, and warnings.

Actions:

- Save.
- Skip.
- Delete card.
- Reprocess.
- Add/apply voice note.
- Resolve duplicate.
- Save valid cards in bulk where safe.

### 9.3 Duplicate contact choices

- **Update existing:** intentionally replace chosen existing fields.
- **Merge information:** fill blank existing fields and append notes without overwriting populated fields.
- **Keep both:** save as a separate contact.
- **Skip new:** keep the existing contact and skip the card.

The current web implementation does not fully distinguish Update and Merge. The mobile build must implement the plain-language behavior above and the backend must enforce it consistently.

### 9.4 Reprocess rule

Reprocess currently does not consume another credit. Product must approve whether it remains free, has a retry limit, or becomes billable before Prod finalises the mobile UI and API contract.

---

## 10. Voice notes

Support voice notes for a staged card, queued card, review card, saved contact, selected contacts, or a batch where the backend permits it.

Requirements:

- Ask for microphone permission only when recording starts.
- Show waveform/level, timer, pause/stop where supported, playback, delete, and re-record.
- Maximum recording length: 60 seconds.
- Maximum upload: 12 MB.
- Use expo-audio, not the older expo-av package.
- Keep recording in persistent app storage until upload succeeds; cache storage alone is not sufficient.
- Transcribe through the backend provider order.
- Show transcript and structured fields before applying.
- Structured information may include interest, budget, follow-up, and special requirement.
- Applying to multiple contacts needs an additional confirmation and result summary.
- Draft audio remains private and is deleted on logout/account deletion or explicit removal.

---

## 11. Contacts, team, and follow-up

### 11.1 Contact list

- Search name, phone, company, email, city, exhibition, tags, notes, and assignee.
- Filter by exhibition, assignee, city, state, review status, and sync status.
- Use contact cards showing name, company, mobile, city, exhibition, assignee, and review/sync state.
- Show original-script identity separately from English/transliterated identity.
- Support pull-to-refresh and server-side pagination as volumes grow.

### 11.2 Contact detail

Actions:

- WhatsApp.
- Call.
- Email.
- Edit.
- Assign.
- Save to device contacts.
- Export/share.
- Sync to Google when connected.
- Delete with confirmation.

Do not expose private source images after the retention period.

### 11.3 Contact fields

Support all fields used by the 29-column web export, including:

- Person names and native-script names.
- Company and native-script company.
- Designation, department, industry.
- Primary, WhatsApp, secondary, and office numbers.
- Primary/secondary email.
- Website and LinkedIn.
- Address, city, state, country, postal code.
- Native-script city/state and card language.
- Exhibition/list and event date.
- Tags, notes, voice transcript, interest, budget, follow-up, special requirement.
- Assignee and system identifiers/statuses.

The mobile list displays only a clean subset; the edit/detail screen preserves the complete record.

### 11.4 Team assignment

- List, add, and remove workspace team-member names.
- Assign one contact or bulk-selected contacts.
- Removing a team member unassigns their contacts.
- Current team members are labels, not separate customer logins, unless a future user/role project explicitly changes this model.

### 11.5 WhatsApp and email outreach

- Use the shared workspace templates and catalogue URL.
- Support placeholders for name, first name, company, city, and exhibition.
- Single outreach opens the correct device app with a preview.
- Bulk WhatsApp remains step-by-step and requires the customer to press Send for each message unless an approved messaging API is added.
- Skip contacts without usable numbers and show a summary.
- Never silently send messages in the background.

### 11.6 Export and native share

- Excel, CSV, and VCF use the same selected contacts/filters.
- Preserve spreadsheet formula-injection protection.
- Download to app-private storage and open the native share sheet.
- Delete temporary export files after the sharing/recovery period.
- VCF may also be imported into device contacts after explicit permission and confirmation.

---

## 12. Exhibitions, templates, and workspace settings

### Exhibitions/lists

- Create, choose, rename, activate, archive, and delete an empty list.
- One active list at a time.
- Remember the active list for the scan session.
- Never carry event date/name from one exhibition into another.
- Show list-level contact and pending counts.

### Shared templates

- Up to 40 templates.
- Template name up to 80 characters.
- Body up to 4,000 characters.
- Catalogue URL up to 500 characters and HTTP/HTTPS only.
- Settings are shared between mobile and web for the workspace.

---

## 13. Google integration

Google sign-in and Google feature access are separate.

### Sign-in

- Request only basic identity scopes.
- Match an existing verified identity/email or create a new workspace.
- Do not silently grant Contacts or Sheets permission.

### Google Sheets

- Request the file-limited Drive/Sheets permissions used by the backend.
- Create the Contacts worksheet and expected headers.
- Sync the selected/list-filtered contacts.
- Show added, updated, skipped, and failed counts.
- Do not clear customer-added Google data without an approved migration rule.

### Google Contacts

- Request Contacts permission only when selected.
- Require exhibition/event context.
- Create/use the event contact-group label.
- Create and update Google records without deleting them.
- Store resource IDs/etags/statuses on the backend.
- Disconnect removes local tokens but does not delete Google-side contacts or sheets.

### Mobile OAuth

- Use a browser-based or provider-supported OAuth flow with PKCE where applicable.
- Use verified Android App Links or an app-specific redirect registered with Google and the backend.
- Bind OAuth state to the authenticated device session and requested feature.
- Expire and consume the callback code once.
- Never put access or refresh tokens in the deep-link URL.

---

## 14. Billing, plans, and Google Play compliance

### 14.1 Product plans

| Plan | Price | Included scans | Validity |
|---|---:|---:|---:|
| Monthly | ₹499 | 150 | 1 month |
| Quarterly | ₹799 | 300 | 3 months |
| Annual | ₹2,999 | 1,500 | 12 months |
| Extra scans | ₹499 | 100 | Requires active paid plan |

Support pay-once and subscription offerings only where the selected store-compliant billing method supports them.

### 14.2 Critical Android billing decision

Scan plans and top-ups unlock digital in-app functionality. A Play-distributed app generally must use Google Play Billing unless an applicable enrolled alternative-billing program applies.

Prod must choose and approve one path before implementing the mobile purchase screen:

1. **Google Play Billing:** create matching products/subscriptions, verify purchases on the backend, map them into the existing payment/subscription and ledger model, acknowledge purchases, support restore/reconciliation, and keep web/Razorpay entitlements compatible.
2. **India alternative billing/user choice:** formally enrol the app, implement Google Play’s alternative billing APIs and required choice experience, keep Razorpay as the alternative provider, report authorised transactions within the required time, provide subscription management/customer support, and pay applicable service fees.
3. **Consumption-only mobile app:** show current entitlement but do not sell or link to prohibited external purchase flows inside the Play build. Customers purchase through an allowed out-of-app channel communicated outside the app.

Do not simply embed the existing Razorpay web checkout in the Play build without completing the applicable Google Play programme and reporting requirements.

### 14.3 Billing behavior

- Only verified provider/store events grant a plan or credits.
- Idempotent verification prevents double-credit.
- Admin grants never create fake payment records.
- Show whether access came from customer payment or admin grant.
- Payment failure, cancellation, expiry, refund, chargeback, and renewal update the entitlement and admin views.
- Restore/reconcile purchases after reinstall or device change.
- Pending cards resume when an entitlement becomes active.
- The backend remains the entitlement authority, not the receipt stored on the phone.

---

## 15. Account, legal, support, and deletion

Account shows:

- User and workspace.
- Current plan, billing mode, subscription state, usage, top-up balance, and expiry/renewal.
- Google connection.
- WhatsApp message settings.
- Team.
- Privacy Policy, Terms, Data Retention, Contact, and support.
- Sign out.
- Delete account.

### Self-service deletion

1. Explain that deletion cannot be undone and recommend export.
2. Require clear confirmation.
3. Call the backend deletion flow.
4. Revoke every device session.
5. Delete mobile cached contacts, images, voice, exports, tokens, queue items, and logs.
6. Explain that data already written to Google remains there.
7. Keep only the minimal permitted admin analytics/audit record.

### Admin pending deletion

- Mobile access stops immediately.
- The backend purge runs after 30 days.
- The purge job is monitored, retry-safe, and audited.
- The mobile app must not promise recovery unless the product defines a restoration window and admin action.

---

## 16. Push notifications and deep links

### Push use cases

Optional push notifications may cover:

- Extraction completed.
- Cards need review.
- Upload failed.
- Credits low/exhausted.
- Plan/payment status changed.
- Admin invitation received.
- Account status/support notice.

Rules:

- Ask permission after explaining value, not at first launch.
- Never include full contact details, card images, tokens, OTPs, or sensitive notes in notification text.
- Deep link only after session/account validation.
- Store device push tokens against a device session.
- Remove invalid/uninstalled tokens and revoke tokens on logout/deletion.
- Provide notification preferences.

Remote push notifications require an Expo development build/store build and proper FCM credentials; they are not a valid Expo Go-only acceptance test.

### Deep-link destinations

- Email verification.
- Password reset.
- Admin invitation claim.
- Google auth callback.
- Card needing review.
- Contact detail.
- Account/billing status.

Validate all identifiers server-side and fall back safely when content was deleted or belongs to another workspace.

---

## 17. Required backend and API work

The mobile frontend cannot be production-ready with the backend literally unchanged.

### 17.1 Device-session authentication

Add a proper mobile session model:

- Device session ID.
- User/workspace ID.
- Hashed rotating refresh token.
- Access-token expiry.
- Device/platform/app version.
- Push token and notification preference.
- Created, last-used, revoked, and expiry timestamps.

Required behavior:

- Mobile OAuth exchange returns a short-lived access token plus rotating refresh token, not only a browser cookie.
- WhatsApp OTP, email/password, and invitation claim can issue the same device-session credentials.
- Accept Authorization: Bearer on customer APIs.
- Bearer-authenticated writes do not rely on browser CSRF cookies; cookie-based web writes keep CSRF protection.
- Refresh rotation detects reuse and revokes the affected token family.
- Logout revokes the current session; password reset and account deletion revoke all sessions.
- Suspension/pending deletion is checked on every authenticated request, not only at login.

### 17.2 Existing route groups mobile will reuse

| Capability | Current route group |
|---|---|
| WhatsApp OTP | /api/auth/otp/request and /api/auth/otp/verify |
| Google mobile sign-in | /api/auth/google with mobile mode, callback, then /api/auth/mobile/exchange |
| Overview/onboarding | /api/overview and /api/onboarding |
| Events/lists | /api/collections |
| Upload/Pending | /api/uploads and /api/uploads/process-pending |
| Cards/review | /api/cards and card save/skip/reprocess/delete operations |
| Voice | /api/voice-notes |
| Contacts/team | /api/contacts and /api/team |
| Templates | /api/settings/whatsapp |
| Exports | Excel, CSV, and VCF export endpoints |
| Google | connect/callback/create-sheet/configure/sync/contacts-sync/disconnect |
| Billing | subscription, one-time, top-up, verification, and provider webhooks |
| Account | /api/account |
| Product telemetry | /api/events |

Prod must confirm exact request/response schemas rather than relying on the route summary alone.

### 17.3 Additive endpoints/data

Add or complete:

- Token refresh, device logout, logout-all, and device-session listing/revocation.
- Admin invitation claim and onboarding status.
- Push-token registration/update/removal and preferences.
- Minimum supported app version and maintenance status.
- Optional batch status endpoint optimised for polling.
- Idempotency-key support for uploads, saves, voice apply, and purchase verification.
- Server pagination/cursors for large contacts/card queues.
- Store purchase verification or alternative-billing transaction reporting, depending on the approved billing path.

### 17.4 Network and CORS

- Native React Native requests are not browser-origin requests, so do not solve native authentication with wildcard CORS.
- Use HTTPS and certificate-valid production endpoints.
- Configure restricted CORS only for Expo Web/dev tools if they are intentionally supported.
- Never use wildcard origin with credentials.
- Set timeouts, cancellation, retry classification, and safe error bodies.
- Return a request/correlation ID without leaking internals.

---

## 18. Local data and privacy

### Token storage

Use Expo SecureStore for small secrets. Store only tokens/keys, not the whole contact database.

### Offline queue and cache

- Keep files in app-private storage.
- Encrypt sensitive local structured data with a reviewed approach.
- If an encrypted local database is not available in the chosen Expo runtime, limit offline contact caching rather than storing the full workspace in plain SQLite/AsyncStorage.
- Apply configurable cache size and age limits.
- Never back up authentication tokens or private card/voice files to general Android cloud backup.
- Clear private files after successful upload plus recovery window, logout, user switch, deletion, or remote wipe signal.

### Logging

- Redact names, phones, emails, card images, transcripts, tokens, OAuth codes, payment values, and provider payloads from diagnostics unless explicitly approved and safely minimised.
- Crash reporting uses opaque IDs and environment/release metadata.
- Production builds do not enable network inspectors or verbose API logging.

---

## 19. Permissions

Ask just in time and explain why.

| Permission | Trigger | If denied |
|---|---|---|
| Camera | Start Scan | Offer gallery/files and Settings guidance. |
| Photos/files | Choose existing card/export | Keep camera/manual alternatives where possible. |
| Microphone | Record voice note | Voice feature unavailable; normal edits continue. |
| Contacts | Save to device contacts | Offer VCF/share instead. |
| Notifications | After value explanation | App remains fully usable without push. |
| Biometrics | Customer enables unlock | Continue with normal login/session. |

Do not request background recording. Voice recording should stop when the user ends it or at 60 seconds.

---

## 20. Product telemetry and admin visibility

Every mobile event includes source = mobile, platform, app version, and an idempotency key where it is a milestone.

| Mobile event | Admin result |
|---|---|
| Account registered | Total/new clients and journey update. |
| Invitation claimed | Onboarding checklist advances. |
| First login | Activation journey update once only. |
| Onboarding completed | Client readiness state updates. |
| Pricing viewed | Funnel pricing stage updates. |
| Checkout started | Funnel checkout stage updates. |
| Plan activated/payment failed | Payment/lifecycle/attention updates. |
| Scan completed | Usage, ledger, scans-today, and activation update. |
| Scan failed/non-billable | Operational review metric without consumption. |
| Contact saved/merged | Engagement and journey update. |
| Export completed | Engagement/export count updates. |
| Google connected/disconnected/synced | Integration and engagement update. |
| Account deletion requested/completed | Lifecycle and audit update. |

Rules:

- Never trust a mobile event to grant money, credits, plan access, or permissions.
- Billing, usage, and account state come from verified backend actions.
- Milestone events are idempotent.
- “Engaged” means at least two scan sessions, at least ten lifetime scans, or any completed export/Google sync.
- Daily grouping uses Asia/Kolkata where the admin requirement specifies it.

---

## 21. Current Expo technical baseline

Use the latest stable Expo SDK supported at project start and lock dependency versions. Do not hard-code an outdated SDK number in this product requirement.

Recommended capabilities:

| Capability | Preferred module/approach |
|---|---|
| Navigation | Expo Router or React Navigation, selected once for the project |
| Camera | expo-camera |
| Image preparation | expo-image-manipulator |
| Audio record/playback | expo-audio |
| Files | expo-file-system |
| Native sharing | expo-sharing |
| Device contacts | expo-contacts |
| Notifications | expo-notifications with FCM |
| Biometrics | expo-local-authentication |
| Secret storage | expo-secure-store |
| OAuth/browser | expo-auth-session and expo-web-browser, or supported provider SDK |
| Connectivity | a maintained NetInfo integration |
| Local queue metadata | reviewed persistent store; encrypted where it holds PII |
| OTA updates | expo-updates with explicit runtime versions/channels |
| Error monitoring | approved React Native crash/error service with PII redaction |

### Development-build rule

Expo Go may be used for early layout/prototype work, but production acceptance uses an Expo development build and signed internal/store builds.

Reasons:

- Push notifications require a development build.
- Some provider SDKs and native configuration are not available in Expo Go.
- App links, final app identity, permissions, store billing, and production credentials need the actual app binary.
- Biometric SecureStore behavior can differ in Expo Go.

### Over-the-air updates

- OTA updates may change compatible JavaScript, styling, and assets.
- Native dependency, permission, SDK, or native configuration changes require a new binary.
- Use separate development, preview, and production channels.
- Set an explicit runtime-version policy and never publish an incompatible update.
- Roll out gradually and retain rollback capability.

---

## 22. Performance and reliability targets

- Cold launch to usable cached shell: target under three seconds on a representative mid-range Android device.
- Camera open: target under two seconds after permission.
- User receives immediate local capture confirmation.
- Upload progress appears within one second.
- Lists remain smooth with at least 1,000 contacts through pagination/virtualisation.
- Do not load full-resolution card images into list rows.
- Compress and upload outside the main UI thread where supported.
- Poll adaptively and stop polling in the background.
- All mutating actions are idempotent or protected against double submission.
- API errors preserve the user’s local work.
- Production includes crash reporting, API error monitoring, queue health, payment verification monitoring, and push-delivery monitoring.

---

## 23. Security requirements

- TLS only in production.
- No embedded server, Google, Razorpay, WhatsApp, AI, or admin secrets in the app bundle.
- Backend authorisation checks workspace ownership for every ID.
- The app never assumes a hidden button is permission enforcement.
- OAuth uses state and PKCE/provider-recommended protections.
- OTP and password endpoints retain rate limits and generic account-discovery-safe errors.
- Protect refresh tokens with OS secure storage and rotation.
- Validate deep links and never execute arbitrary URLs.
- Treat card images, contacts, voice, exports, and local notifications as private.
- App switcher previews should obscure particularly sensitive full-card/voice screens if approved by UX.
- Detect unsupported/outdated app versions and require upgrade when an API/security change makes old clients unsafe.
- Run dependency, secret, and mobile static analysis before release.

---

## 24. Testing and acceptance

### Authentication

- WhatsApp OTP expiry, resend, attempts, existing/new account, and failure states pass.
- Email verification, login, forgot/reset, and session revocation pass.
- Google sign-in returns safely through the app link.
- Admin invitation can be claimed once, expires, resends/revokes, and falls back to web.
- Biometric unlock never bypasses revoked server access.

### Scan and offline

- Camera, torch, retake, front/back, gallery, and multi-file import pass on real Android hardware.
- Orientation, HEIC conversion, compression, and limits pass.
- Clear cards consume exactly one scan.
- Low-quality/provider-failed/exact duplicates do not consume scans.
- Kill/relaunch and network loss do not duplicate uploads or charges.
- Pending resumes after reconnect and after verified/admin-granted credits.

### Review and voice

- Required-review reasons are visible.
- All fields preserve multilingual values.
- Update, merge, keep both, and skip follow distinct rules.
- Voice permission, recording, 60-second stop, playback, transcription, correction, single/bulk apply, and deletion pass.

### Contacts and follow-up

- Search, filters, pagination, detail, edit, delete, assignment, outreach, device save, exports, and Google sync pass.
- Formula-safe exports and VCF import pass.
- Temporary files are cleaned.
- Mobile and web see the same saved data.

### Billing

- The approved Play-compliant billing path passes internal testing.
- Provider/store verification, idempotency, restore, renewal, cancellation, refund, failure, and entitlement reconciliation pass.
- No unapproved external-payment link exists in the Play build.
- Admin grants are visible but do not create payment rows.

### Admin-connected behavior

- Mobile registration, login, pricing, checkout, payment, scan, export, and Google events appear correctly in Admin.
- Mobile scan usage and admin dashboard totals agree.
- Admin credit/plan changes update mobile.
- Suspension/pending deletion blocks an already logged-in device.
- Reactivation restores valid access.
- Admin Google disconnect updates mobile.
- Internal notes and admin APIs never appear in the mobile app.
- Deletion purges server data on schedule and wipes local private data.

### Accessibility/device matrix

Test at minimum:

- A supported low/mid-range Android device.
- A recent Android flagship.
- Small and large screen sizes.
- Slow 4G, intermittent network, offline, low storage, and battery saver.
- Font scaling, screen reader, keyboard/switch access, and high-contrast needs.
- Fresh install, upgrade, OTA update, rollback, logout, reinstall, and device change.

---

## 25. Play Store and production release

Required before public launch:

- Application ID/package name and signing ownership controlled by the product owner.
- Play Console developer account and production access.
- Privacy Policy and Data Retention URLs.
- Play Data safety form matching actual collection, sharing, encryption, deletion, and permissions.
- In-app account deletion and public deletion information.
- Camera, microphone, contacts, notifications, and any foreground-service declarations justified by real features.
- Billing programme enrolment and implementation matching Section 14.
- Store listing, screenshots, icon, feature graphic, description, support contact, and test credentials/instructions for review.
- Internal testing, closed testing, staged production rollout, monitoring, and rollback plan.
- Production EAS/project credentials owned by the company, not an individual contractor.
- Backup/recovery documentation for signing and service credentials.

---

## 26. Delivery phases

### Phase 0 — Foundation

- Create Expo TypeScript project.
- Development/preview/production environments.
- Navigation and design tokens.
- API client, device sessions, secure storage, error handling, and status refresh.
- Development build installed on a real phone.

### Phase 1 — Authentication and onboarding

- WhatsApp OTP, email, Google, invitation claim, workspace setup, biometrics.
- Admin-connected registration/onboarding events.

### Phase 2 — Capture and queue

- Camera, front/back, gallery, image preparation, event selection, local queue, uploads, Pending, processing status.

### Phase 3 — Review and voice

- Review form, confidence/warnings, duplicates, reprocess, voice record/transcribe/apply.

### Phase 4 — Contacts and follow-up

- Contacts, filters, detail/edit, team, WhatsApp/call/email, templates, exports, device contacts.

### Phase 5 — Google and account

- Sheets/Contacts OAuth and sync, profile, usage, legal, deletion.

### Phase 6 — Billing

- Implement only the approved Play-compliant billing option and entitlement reconciliation.

### Phase 7 — Notifications and hardening

- Push, deep links, accessibility, performance, telemetry, privacy, security, offline failure testing.

### Phase 8 — Release

- Internal/closed testing, store compliance, staged launch, production monitoring.

A phase is complete only when its acceptance tests pass on a real signed development or preview build.

---

## 27. Product decisions required before implementation

Prod/product owner must decide:

1. Google Play Billing versus enrolled India alternative billing versus consumption-only mobile billing.
2. Whether Reprocess remains free, is limited, or consumes a scan.
3. The final Google/VCF saved-contact name format.
4. Immediate versus end-of-cycle admin subscription cancellation.
5. Maximum offline card count/storage and whether encrypted offline contact caching is in scope.
6. Push-notification scope for V1.
7. Whether auto-capture is V1 or a later enhancement after manual capture is stable.
8. Whether iOS is only architecture-ready or included in the first commercial release.
9. Whether device-session management is visible to customers in Account.
10. How long successfully uploaded local card/voice files remain recoverable before deletion.

Already locked:

- Android first.
- Expo/React Native.
- Separate customer mobile app.
- Same backend/database as web and admin.
- No admin console inside the customer app.
- Pay-to-start.
- Successful billable scan consumes one credit.
- Pre-OCR quality gate and exact-image duplicate protection.
- Usage ledger is authoritative.
- Admin-led invitation claim must work on mobile.
- Admin suspension and deletion apply immediately to device sessions.

---

## 28. Definition of done

The mobile build is complete when a customer can securely self-register or claim an admin-created account, activate legitimate access, capture cards rapidly online or queue them offline, receive exactly-once scan charging, review multilingual results and duplicates, add voice context, manage and contact leads, export or sync them, and manage account data on a real Android device.

At the same time, the separate admin console must accurately show the customer journey and be able to support the client through shared backend data, while its grants, suspensions, integration changes, and deletion actions are safely enforced on the mobile app.

No feature is considered complete only because it works in Expo Go, only on Wi-Fi, only for a demo account, or only in the UI without server-side authorisation, audit, idempotency, and error handling.

---

## 29. Official platform references

- [Google Play Payments policy](https://support.google.com/googleplay/android-developer/answer/9858738)
- [Google Play alternative billing requirements for India](https://support.google.com/googleplay/android-developer/answer/13306652)
- [Expo development builds](https://docs.expo.dev/develop/development-builds/faq/)
- [Expo push-notification requirements](https://docs.expo.dev/push-notifications/what-you-need-to-know/)
- [Expo Audio](https://docs.expo.dev/versions/latest/sdk/audio/)
- [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)
- [Expo OAuth/OpenID guidance](https://docs.expo.dev/guides/authentication/)
- [EAS Update runtime compatibility](https://docs.expo.dev/eas-update/runtime-versions/)
