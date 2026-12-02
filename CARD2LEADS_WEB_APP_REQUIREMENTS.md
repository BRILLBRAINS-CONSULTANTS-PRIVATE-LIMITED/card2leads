# Card2Leads Web Application — Complete Rebuild Requirements

**Document type:** Plain-English product and system requirements  
**Prepared from:** The working customer web app, backend, database schema, public pages, tests, and admin console in this repository  
**Prepared on:** 19 August 2026  
**Product owner:** BrillBrains Consultants Pvt. Ltd.  
**Product name:** Card2Leads

---

## 1. Why this document exists

This document explains the complete Card2Leads product in simple language so that a new product, design, and engineering team can rebuild it from scratch without needing to understand the present source code first.

It covers:

- What the product does.
- Who uses it.
- Every customer-facing screen and journey.
- Card scanning and AI extraction rules.
- Contact, event, team, outreach, export, Google, billing, and account flows.
- The internal administration console.
- Important data, statuses, integrations, limits, security, and operating rules.
- Acceptance checks for deciding whether the rebuilt product behaves like the current one.
- Conflicts and unfinished edges found in the current implementation that must be decided before rebuilding.

This is primarily an **as-built specification**, not a marketing wish list. Where screen text and backend behaviour disagree, the backend behaviour is described as the current working rule and the disagreement is listed in Section 18.

**Approved extension:** Section 9.3 adds administrator-led client onboarding inside the existing Clients panel. This is a requested rebuild requirement; the current admin code supports existing-client operations but does not yet provide this complete creation and invitation flow.

---

## 2. Product in one sentence

Card2Leads turns photographs of business cards into organised, searchable contacts that can be reviewed, enriched with voice notes, assigned to team members, messaged, downloaded, or sent to Google Contacts and Google Sheets.

---

## 3. Main users

### 3.1 Workspace owner or normal customer user

This is the person who signs up, buys scan credits, creates exhibition lists, uploads cards, manages contacts, and connects Google.

The present product stores data under a shared **workspace** or **organisation**. A user can only see records belonging to that workspace.

### 3.2 Follow-up team member

A follow-up team member is currently a name inside the workspace, not a separate login. The customer user creates team-member names and assigns contacts to them. Removing a team member unassigns their contacts.

### 3.3 Internal administrator

An internal administrator uses the separate Card2Leads Admin console to onboard new clients and monitor existing clients, plans, usage, payments, product activity, integrations, and operational issues. A super administrator can also create, disable, and reactivate other administrators.

### 3.4 Demo/test account

One configured email address can be marked as the demo account. It can scan without a normal paid limit and is meant only for demonstrations and testing.

---

## 4. Product areas and navigation

### 4.1 Public website

The signed-out website contains:

- Product introduction and “Get Started” action.
- Explanation of the scanning workflow.
- Feature descriptions.
- Google integration explanation.
- Pay-once and subscription pricing tabs.
- Extra scan-credit offer.
- Frequently asked questions.
- Sign-up and log-in actions.
- Privacy Policy, Terms of Use, Data Retention, and Contact pages.
- Search-engine metadata, social sharing metadata, and crawlable fallback content.

### 4.2 Signed-in customer application

The primary navigation contains four areas:

1. **Upload** — scan or upload cards and manage cards waiting to be processed.
2. **Review** — watch the processing queue and manually handle exceptional cards.
3. **Contacts & Exports** — search, filter, edit, assign, message, export, and sync contacts.
4. **Account** — manage plan, scan credits, Google connection, outreach messages, legal links, and account deletion.

The application must work on desktop and mobile. On small screens the navigation becomes a compact bottom-style set of Scan, Queue, Contacts, and Account actions.

### 4.3 Internal administration console

The admin console is a separate application in `admin-ui/`; it does not share customer navigation or sessions. Its navigation contains:

1. Dashboard.
2. Clients, including administrator-led client onboarding.
3. Analytics.
4. Payments.
5. Activity / Audit.
6. Settings.

---

## 5. Complete customer journey

## 5.1 Visit the public website

1. A visitor opens Card2Leads.
2. The visitor can read what the product does without creating an account.
3. The visitor can view features, how the process works, pricing, FAQs, and legal pages.
4. Choosing a price plan opens account creation and remembers the selected plan.
5. After the visitor signs in and finishes workspace setup, Card2Leads should return them to the Account page and open checkout for the remembered plan.
6. Choosing extra scan credits while signed out remembers that intent. After sign-in, the customer is taken to Account. A paid active plan is still required before the extra-credit pack can be bought.

## 5.2 Create an account with email and password

1. The visitor selects **Create account**.
2. They enter full name, email address, password, and accept the Terms and Privacy Policy.
3. Password rules are:
   - At least 10 characters.
   - At least one lowercase letter.
   - At least one uppercase letter.
   - At least one number.
   - At least one symbol.
4. Duplicate email addresses are rejected.
5. Card2Leads creates a pending workspace and sends an email-verification link.
6. The verification link is valid for 24 hours.
7. The customer cannot log in by password until the email is verified.
8. The customer can request a new verification email.
9. Opening a valid link verifies the email, activates the user, signs them in, and continues to workspace setup.
10. In local development, when email delivery is not configured, the app may display the verification link directly for testing. Production must never expose this shortcut.

## 5.3 Log in with email and password

1. The customer enters email and password.
2. Incorrect credentials return one generic error so the app does not reveal whether an email exists.
3. An unverified account receives a verification reminder and a resend option.
4. A successful login creates a signed, secure session.
5. The current customer session lasts up to the configured number of days; the present default is 30 days.
6. Logging out destroys the server session and clears the browser cookie.

## 5.4 Forgot and reset password

1. A customer chooses **Forgot password**.
2. They enter their email address.
3. The app always gives the same neutral response whether or not the email exists.
4. If the account exists, a reset link valid for one hour is sent.
5. The new password must follow the same strong-password rules.
6. Completing the reset signs out all existing sessions for that user.
7. The customer then logs in using the new password.

## 5.5 Sign in or sign up with Google

1. The visitor chooses **Continue with Google**.
2. Card2Leads requests only basic identity information for sign-in: profile, email, and OpenID identity.
3. Google must confirm that the email is verified.
4. If the Google identity or verified email matches an existing Card2Leads user, the existing workspace is opened.
5. If no account exists, Card2Leads creates a new workspace and user, then continues to workspace setup.
6. Google sign-in must remain separate from Google Contacts and Google Sheets access. Signing in with Google must not silently grant contact or spreadsheet permissions.

## 5.6 Sign in or sign up with WhatsApp OTP

1. The visitor chooses **Continue with WhatsApp**.
2. They enter a mobile number. A bare Indian 10-digit number is treated as an Indian number by default.
3. Card2Leads sends a six-digit one-time code through an approved WhatsApp authentication template.
4. The code expires after five minutes.
5. The customer must wait 60 seconds before asking for another code.
6. A number can receive at most five codes in one hour.
7. The user gets at most five wrong attempts before needing a new code.
8. An existing user with that phone number is logged in.
9. If the number is new, Card2Leads creates a new phone-based account and workspace, then continues to workspace setup.
10. If WhatsApp OTP is not configured, the app tells the visitor to use email instead.

## 5.7 Native mobile wrapper introduction

When the same web application runs inside the supported native wrapper:

1. A first-time signed-out user sees a short splash screen.
2. Two introduction slides explain card capture and voice-note/export features.
3. The user can move forward, go back, swipe, skip, or continue to login.
4. The introduction is remembered on that device and is not shown again unless local app data is cleared.
5. Native haptic feedback can be triggered for important actions.
6. Google mobile sign-in and Google connection return through the `easysave://` deep-link scheme.

## 5.8 Complete workspace setup

Every newly created account must complete one setup screen before entering the main app.

Required information:

- Customer’s name.
- Company or business name.
- Phone number.

Optional information:

- Default exhibition or event name.

Rules:

- The company name becomes the workspace name.
- The phone number must contain at least seven digits.
- The first exhibition/contact list is not created during setup. It is created when the customer names their first list or starts their first upload.
- The customer can log out from the setup screen.

## 5.9 Activate a plan

Current backend behaviour is **pay to start**:

1. A normal new workspace has zero scan allowance.
2. The customer may still stage card images in Pending, but the app must not read them until a plan or administrator-granted allowance is active.
3. Attempting to process cards without credits opens a plan-choice prompt.
4. The customer can choose a pay-once plan or a recurring subscription.
5. Payment is completed through Razorpay Checkout.
6. The backend, not the browser, must verify the payment before adding scans.
7. Payment cancellation and failure must be shown clearly without activating the plan.
8. A successful verified payment updates the plan, usage allowance, payment history, usage ledger, and admin analytics.

## 5.10 Create or choose an exhibition/contact list

Contacts are organised into lists, normally one list per exhibition or event.

1. On the first upload, the customer is asked to name an exhibition/event and the contact list.
2. The event date is optional during list creation.
3. The event name is required.
4. The list name defaults to the event name if left blank.
5. Creating a new list makes it the active list and archives the previously active list.
6. Existing lists remain available for choosing and exporting.
7. Uploading to an existing list makes that list active.
8. A list can be deleted only when it has no live cards and no saved contacts.
9. Deleting the active empty list activates the most recently updated remaining list.
10. Every card and saved contact must keep the list’s exhibition name and date. A new event must never inherit the previous event’s labels.

## 5.11 Add card images

The customer can:

- Choose one or many images from the device.
- Take a new photo using the rear-facing camera.
- Drag and drop images on desktop.
- Add an optional back image to a front image.
- Replace or remove the back image.
- Remove individual selected cards.
- Clear the whole not-yet-uploaded selection.

Rules:

- One photo should show one business card.
- The front must be chosen first.
- Front and back are stored and processed as one card/contact.
- Supported input types are JPEG/JPG, PNG, WebP, HEIC, and HEIF.
- Maximum 200 cards in one request.
- Maximum 10 MB for each front or back file after client preparation.
- Maximum 150 MB combined server request.
- The browser prevents a very large raw selection above roughly 600 MB and asks the user to split it.
- Duplicate selections in the same browser batch are ignored.
- JPEG, PNG, and WebP images are automatically oriented, resized to a maximum side of 1,600 pixels, lightly enhanced, and converted to JPEG at approximately 88% quality.
- Other supported types may be uploaded in their original form if the browser cannot preprocess them.
- The screen should teach users to fill the frame, use even light, avoid glare and shadows, and hold the camera steady.

## 5.12 Choose immediate processing or Pending

The customer has two upload choices.

### Option A — Add to Pending

1. Images are uploaded and stored without AI reading.
2. This is allowed even when the customer has no scan credits.
3. The customer is moved to the Pending sub-tab.
4. They can review thumbnails, delete poor images, and add a voice note to a card.
5. They choose **Start processing** when ready.
6. Starting processing requires scan credits.
7. **Clear all** permanently deletes every staged card after confirmation.

### Option B — Upload and read now

1. Images are uploaded and immediately placed in the processing queue.
2. This requires at least one available scan credit.
3. The customer sees progress wording and an estimated time.
4. Navigation-away protection is enabled while the browser is preparing and uploading files.
5. The customer is sent to Review after the upload request completes.

## 5.13 Background processing

1. Uploaded cards are stored first and processed in the background.
2. The server takes up to five queued cards per cycle.
3. AI calls run with configurable parallelism between one and five; the current default is three.
4. Smaller queues are polled more frequently by the browser so results appear quickly.
5. If a workspace has fewer credits than queued cards, only the cards covered by the remaining credits are processed. The rest stay queued.
6. Queued cards resume automatically after a plan reset, upgrade, top-up, or administrator credit adjustment.
7. The Review and Contacts counts refresh automatically while cards are moving through the queue.
8. Automatic refreshing must pause while the customer is typing, recording audio, or using a modal so work is not lost.

## 5.14 Image-quality and exact-image duplicate checks

Before or during queue processing:

- An image whose smaller dimension is below 300 pixels is treated as too low-resolution for reliable extraction.
- A low-resolution card should not consume a scan credit.
- The system calculates an image checksum.
- An identical image in the same batch or already stored in the same workspace is skipped without a second AI call and without a second scan charge.
- A previously saved image can be scanned again after its saved contact is deleted, because deletion releases the source card.
- Image duplicates are checked only inside the same workspace.

The current code only measures resolution at this stage; it does not perform a full automatic blur, glare, crop, or shadow analysis. See Section 18.

## 5.15 AI business-card extraction

The extraction service must:

1. Try the configured AI providers in the configured order.
2. Prefer Gemini by default, with OpenAI as fallback. The order can be changed to prefer OpenAI.
3. Use the front and optional back as one combined card.
4. Return structured JSON only.
5. Extract only text actually visible or strongly supported by the image.
6. Never invent names, companies, phone numbers, emails, countries, or links.
7. Handle horizontal, vertical, rotated, and upside-down cards without bothering the user with rotation warnings.
8. Handle multilingual cards.
9. Store an English/Latin transliteration for key searchable fields and preserve exact original-script text separately.
10. Recognise multiple people on one card and use primary, secondary, and tertiary name/phone fields.
11. Keep a printed country dial code but not invent one during extraction.
12. Put a number specifically marked with a WhatsApp icon into the WhatsApp field.
13. Separate mobile and office/landline numbers.
14. Preserve slash-separated office alternatives or extensions.
15. Put only values containing `@` in email fields; domains without `@` belong in Website.
16. Return overall confidence, confidence per field, raw visible text, and plain-language warnings.
17. Optionally run a second OpenAI verification pass when high-accuracy mode is enabled.

If no AI service is configured, or all configured providers fail, the system creates an empty manual-review result with an explanation instead of inventing data.

## 5.16 Extraction cleanup and helpful fallbacks

After AI extraction, Card2Leads normalises the result:

- If the person name is missing but a company name exists, the company name is also used as the contact name.
- If the primary mobile is missing but a secondary or office number exists, the most prominent available number becomes the primary mobile.
- Multiple primary numbers are separated into primary and secondary fields.
- Invalid website-like values are removed from email fields.
- Duplicate warnings are collapsed.
- A known Indian city can fill a missing state.
- State names are normalised to consistent title case.
- Confidence is capped when important fields are missing.
- The contact receives the active event name and event date from its list, regardless of what the card image said.

## 5.17 Automatic contact save

The current main flow automatically saves a contact when background processing finishes.

1. The saved contact belongs to the same workspace and event list as the card.
2. The uploader becomes the owner.
3. Missing or malformed fields do not block the save.
4. Instead, the contact is saved with a **Needs review** flag and plain-language reasons.
5. A saved card leaves the Review queue and appears in Contacts.
6. A recent-scans strip lets the customer quickly open WhatsApp for recently saved contacts.
7. A storage or unexpected save failure leaves the card in Review for manual action.

## 5.18 Duplicate contact handling

Saved-contact duplicates are primarily detected by normalised primary mobile number inside the same workspace.

### Automatic queue behaviour

When a newly scanned card matches an existing saved contact:

- Keep the existing contact.
- Fill only fields that are blank on the existing contact.
- Never replace a populated existing field with data from the new scan.
- Append new notes if the same note is not already present.
- Mark the contact as merged.
- Mark it pending for Google Sheets if the newly filled information needs to be synced.

### Manual Review behaviour

If a customer manually saves a matching card, they see these choices:

- **Update existing** — replace the existing contact fields with the reviewed card fields.
- **Merge information** — the current implementation also replaces fields in this manual path, even though the label suggests fill-blanks-only behaviour. This must be clarified before rebuild.
- **Keep both** — create a second saved contact with the same mobile number.
- **Skip new contact** — keep the existing contact and mark the new card skipped.
- **Cancel** — return to review without saving.

## 5.19 Review queue and manual correction

Review displays:

- Number still in queue.
- Number ready for manual save.
- Scan-limit warning when queued work cannot continue.
- A preview of each queued or exceptional card.
- Extracted fields and confidence warnings.
- Front/back indicator.
- Voice-note summary and playback when available.

For a card that needs manual handling, the customer can:

- Correct any visible contact field.
- Save it.
- Use Ctrl/Cmd + Enter to save.
- Add or replace a voice note.
- Reprocess the image.
- Skip the card.
- Delete the card after confirmation.
- Save all completed cards that have both name and mobile number.
- Add one common voice note to the batch, with an extra confirmation before applying it to all.

The present reprocess action runs AI again but does not deduct another scan credit. The rebuilt product should preserve or explicitly change this rule.

## 5.20 Voice-note flow

Voice notes can be attached to:

- One staged card.
- One queued/review card.
- A review batch.
- One saved contact.
- Several selected saved contacts.

Flow:

1. The customer allows microphone access.
2. They start recording and see a live waveform and timer.
3. A recording automatically stops at 60 seconds.
4. The customer can stop earlier, play it back, delete it, or record again.
5. Card2Leads transcribes the audio automatically.
6. Google Speech-to-Text is tried first when configured; OpenAI transcription is the fallback.
7. Supported audio formats include WebM, OGG, MP3/MPEG, MP4/M4A, WAV, and AAC.
8. Maximum audio upload size is 12 MB.
9. The transcript is kept in its original spoken form.
10. Card2Leads extracts or suggests Interest, Budget, Follow-up, Special Requirement, and Summary.
11. If OpenAI structuring is unavailable, simple keyword-based extraction is used.
12. The customer can edit the transcript and every structured field before applying it.
13. If no speech is detected, the app suggests checking the microphone, recording again, or typing the note.
14. Failed transcription can be retried without recording again.
15. Applying a note to several records requires a second confirmation.
16. Applying the note adds its transcript to Remarks and stores the audio link and structured sales fields.
17. A draft recording can be deleted. An applied recording cannot be deleted through the draft endpoint; it must be replaced or removed as part of the related contact workflow.
18. The app stops an active recording if the native app is paused.

## 5.21 Contacts list

The Contacts screen shows workspace-wide saved contacts, newest first.

It must support:

- Empty state with a route back to Upload.
- Search by name, phone, company, email, city, tag, remarks, assignee, or exhibition.
- Search delay of about 300 milliseconds so the server is not called for every keystroke.
- Filters for exhibition, assignee, city, and state.
- Unassigned filter.
- Clear-search and clear-filter actions.
- Select one, several, or all currently visible contacts.
- Compact and Extended column views, remembered on that browser.
- Original-script name/company with English transliteration where relevant.
- Saved contact name preview.
- Needs-review indicator.
- Google Contacts sync status.
- Team assignment.
- Voice-note status.
- Quick WhatsApp or email action.

### Compact table fields

- Contact name, company, and designation.
- Saved contact name.
- Mobile number.
- City/state.
- Exhibition.
- Voice-note status.
- Google sync status.
- Team member.
- Row actions.
- WhatsApp or email action.

### Extended table adds

- Country code.
- WhatsApp number.
- Designation.
- Email.
- Website.
- Address.
- State code.
- Country.
- Card language.
- Tags.
- Remarks.

## 5.22 Edit or delete contacts

1. A customer can edit the standard contact fields in a modal.
2. Name and mobile number are shown as required in the browser form.
3. The backend still follows the broader “save but flag for review” approach for extracted records; direct editing should validate duplicate mobile numbers.
4. Editing a Google-Sheets-synced contact marks it pending for a later sheet sync.
5. A customer can delete one contact after confirmation.
6. A customer can bulk-delete selected contacts after confirmation.
7. Deleted contacts disappear from normal lists and future exports.
8. Deleting a contact also releases/deletes its source card so that the same image can be scanned again.

## 5.23 City and derived location details

When a contact has no city, the table offers **Add city**.

After the city is saved:

- The city is title-cased.
- A known Indian city can automatically fill the state.
- A two-letter Indian state code is derived where possible.
- Non-Indian contacts can use the phone country or explicit country to derive a country code.
- Saved contact names and future exports/syncs use the updated location.

## 5.24 Saved contact name

Card2Leads creates a readable, searchable display name for exports, VCF, Google Contacts, and the on-screen preview.

The current live format is:

`State code. Exhibition and year. Person name. Company. City`

Unknown pieces are left out. The company is left out when it is the same as the person name.

Example:

`MH. IIJS 2026. Sampatlal Soni. Soni Jewellers. Amgaon`

The exact format is a known change point because four current tests still expect an older bracketed format. See Section 18.

## 5.25 Team assignment

1. The customer can create a team member using a name up to 80 characters.
2. Blank names are rejected.
3. Duplicate names are rejected case-insensitively.
4. Team members are sorted by name.
5. A contact can be assigned, reassigned, or unassigned.
6. Several selected contacts can be assigned to one team member in sequence.
7. Removing a team member unassigns every contact assigned to that member.
8. Team members do not have login access in the current product.

## 5.26 WhatsApp message templates and catalogue

Message settings belong to the workspace and are shared across users and devices.

The customer can:

- View starter messages.
- Edit an existing message.
- Save it.
- Save the text as a new named message.
- Delete a message while keeping at least one.
- Choose the default message.
- Add a catalogue link.
- Preview the personalised result.

Limits and rules:

- Up to 40 saved messages.
- Message name up to 80 characters.
- Message body up to 4,000 characters.
- Catalogue link up to 500 characters.
- Catalogue links must begin with `http://` or `https://`.
- Supported replacement tags are `{name}`, `{firstName}`, `{company}`, `{city}`, and `{exhibition}`.
- The catalogue link is added at the end of the message.
- Older browser-only message settings are migrated to the shared workspace when possible.

## 5.27 One-to-one WhatsApp and email outreach

1. For WhatsApp, an explicitly extracted WhatsApp number is preferred; otherwise the mobile number is used.
2. Indian 10-digit mobile numbers default to country code 91 for the WhatsApp link.
3. Clicking WhatsApp opens `wa.me` in a new tab with the default message personalised and ready.
4. Card2Leads does not press Send; the customer sends the message from WhatsApp.
5. When no usable WhatsApp number exists but an email exists, the app opens the device email client.
6. The email receives a subject based on the exhibition and the same personalised body.

## 5.28 Bulk WhatsApp outreach

1. The customer selects contacts and chooses WhatsApp.
2. Contacts without usable numbers are counted and skipped.
3. The customer chooses or edits a message and catalogue link.
4. A preview shows the next contact’s personalised message.
5. The app opens one WhatsApp chat at a time.
6. The customer clicks again to open the next contact’s chat.
7. Progress shows how many chats have been opened.
8. The customer still presses Send separately in each WhatsApp chat.
9. The dialog offers a VCF download first so phone contacts can show the saved names in WhatsApp.

## 5.29 Download exports

Supported formats:

- Excel `.xlsx`.
- CSV `.csv` with UTF-8 BOM for spreadsheet compatibility.
- VCF `.vcf` for importing contacts into a phone or address book.

Export scopes:

- Selected contacts.
- All workspace contacts.
- Contacts matching current search and filters.
- One team member’s contacts.
- Unassigned contacts.
- A specific exhibition/list where that route is used.

Rules:

- Excel, CSV, and VCF must use the same selection rules.
- File names describe the scope and include the current date.
- Dangerous spreadsheet values beginning with `=`, `+`, `-`, or `@` are escaped to prevent formula injection.
- Each download is rate-limited and recorded in the customer audit log and product analytics.

### Excel and CSV columns

1. Saved Contact Name.
2. Name.
3. Name (Original Script).
4. Mobile Number.
5. Country Code.
6. Phone Country.
7. WhatsApp Number.
8. Secondary Mobile Number.
9. Company Name.
10. Company Name (Original Script).
11. Designation.
12. Office Number.
13. Email Address.
14. Secondary Email.
15. Website.
16. Address.
17. Address (Original Script).
18. City.
19. State.
20. State Code.
21. Postal Code.
22. Country.
23. Card Language.
24. Exhibition Name.
25. Exhibition Date.
26. Remarks.
27. Voice Note.
28. Tags.
29. Created Timestamp.

### VCF content

VCF includes, where available:

- Saved display name.
- Primary and secondary mobile numbers.
- Office number.
- Primary and secondary email.
- Company and designation.
- Website.
- Postal address.
- Original-script details and card language in Notes.
- Remarks and voice transcript.
- Exhibition label/category.
- Stable Card2Leads contact identifier.

## 5.30 Connect Google Sheets

1. Google integration is optional.
2. The customer connects Google only when they choose a Google feature.
3. Google Sheets access uses the file-limited `drive.file` permission plus basic identity scopes.
4. The permission allows Card2Leads to work with files it creates or files explicitly opened for the app, rather than the user’s entire Drive.
5. Access and refresh tokens are encrypted at rest.
6. The Account page shows the connected Google email and whether an older connection needs renewed permission.
7. Disconnecting clears stored tokens and attempts to revoke the refresh token.
8. Existing spreadsheets remain in the customer’s Google Drive after disconnecting.

## 5.31 Create and sync a Google Sheet

1. The customer connects Google Sheets.
2. They create a Google Sheet for an exhibition/list.
3. Card2Leads creates a spreadsheet with a worksheet named **Contacts**.
4. The 29 export headings are written to row 1.
5. Existing contacts for that list are synced immediately.
6. A manual sync later adds new contacts and updates existing rows.
7. Each contact stores its Google Sheet row number and sync status.
8. Individual failures are recorded while other contacts continue.
9. If the header schema has changed, the current implementation rewrites the complete Contacts sheet with the current schema and current list contacts.
10. The customer can open the created Google Sheet from Card2Leads.
11. Card2Leads must never delete or trash a Google Drive file.

## 5.32 Connect and sync Google Contacts

1. Google Contacts access is requested separately through the Google Contacts permission.
2. The customer selects one or more saved contacts.
3. Every synced contact needs an exhibition name and event date.
4. If either is missing, the customer is asked to supply them and sees the resulting label preview.
5. Card2Leads creates or finds a Google Contact Group such as `IIJS 2026 - 18 Jul 2026`.
6. Each selected contact is created or updated in Google People/Contacts and added to that group.
7. The payload can include name, phones, emails, organisation, designation, department, address, URLs, remarks, and Card2Leads reference fields.
8. Card2Leads stores Google’s contact resource name and version tag so later syncs can update the same Google contact.
9. Each contact is marked Synced or Failed, and the first failure is shown to the customer.
10. Google recommends sequential changes for one account, so the current implementation syncs contacts one at a time.
11. Card2Leads must not delete Google contacts. Disconnecting or deleting Card2Leads data does not remove already-created Google contacts.

## 5.33 Account and billing page

The Account page shows:

- User name, email, and workspace.
- Current plan.
- Scans used, scan limit, remaining scans, and extra-credit balance.
- Usage progress meter.
- Plan status and expiry/renewal date.
- Pay-once and subscription tabs.
- Extra scan-credit pack.
- Google Sheets connection and disconnect action.
- Workspace WhatsApp message settings.
- Privacy, Terms, and Data Retention links.
- Permanent self-service account deletion.

## 5.34 Self-service account deletion

1. The customer chooses Delete account.
2. The app clearly says the action cannot be undone and recommends exporting first.
3. The customer confirms.
4. The backend deletes private card images and voice recordings.
5. It deletes the workspace’s sessions, contacts, cards, batches, lists, voice-note records, Google connections, sheet configurations, sync records, users, organisation, and customer audit logs.
6. The browser session is cleared.
7. A minimal product event may remain in the separate admin analytics store to record that deletion occurred.
8. Content already written to Google Contacts or Google Sheets remains in Google and must be managed there.

---

## 6. Pricing and scan-credit rules

### 6.1 Pay-once plans

| Plan | Price | Included scans | Validity | Renewal |
|---|---:|---:|---:|---|
| 1 month | ₹499 | 150 | 1 month | No automatic renewal |
| 3 months | ₹799 | 300 | 3 months | No automatic renewal |
| 1 year | ₹2,999 | 1,500 | 12 months | No automatic renewal |

### 6.2 Subscription plans

| Plan | Price | Included scans | Billing period | Current configured cycle count |
|---|---:|---:|---:|---:|
| Monthly | ₹499 | 150 | Every month | 12 cycles |
| Quarterly | ₹799 | 300 | Every 3 months | 8 cycles |
| Annual | ₹2,999 | 1,500 | Every year | 5 cycles |

The public UI describes these as automatically renewing subscriptions. The configured finite cycle counts above should be confirmed before rebuild.

### 6.3 Extra scans

- ₹499 for 100 extra scans.
- This is a one-time purchase.
- It can be purchased only while a paid pay-once plan or subscription is active.
- It does not start or change a subscription.
- Unused purchased scans are carried into a plan change or new period under the current business logic.

### 6.4 Scan consumption

- One successful provider-processed card consumes one scan.
- Front and back together still count as one card/scan.
- Staging a card does not consume a scan.
- An exact duplicate image that is skipped does not consume a scan.
- A card rejected by the low-resolution check does not consume a scan.
- A provider failure is intended not to consume a scan.
- Reprocessing a card currently does not consume another scan.
- A plan period resets base-plan usage when a genuinely new subscription period is received.
- A pay-once plan starts a new allowance and expiry period after verified payment.
- No customer-controlled value may directly add credits; only verified provider events or authorised admin actions may do so.

---

## 7. Contact information model

The rebuilt system must be able to store the following information even if every field is not visible in every form.

### 7.1 Person and organisation

- Primary name.
- Primary name in original script.
- Secondary name.
- Tertiary name.
- Company name.
- Company name in original script.
- Designation.
- Designation in original script.
- Department.

### 7.2 Phones and online details

- Primary mobile number.
- Normalised primary mobile for duplicate checking.
- Explicit WhatsApp number.
- Secondary mobile number.
- Tertiary mobile number.
- Office number or extension.
- Phone country code.
- Phone country.
- Primary email.
- Secondary email.
- Website.
- LinkedIn URL.

### 7.3 Address and language

- Address.
- Address in original script.
- City.
- City in original script.
- State.
- State in original script.
- State code.
- Postal code.
- Country.
- Main card language.
- Main card script.

### 7.4 Event, follow-up, and notes

- Exhibition/event name.
- Exhibition/event date.
- Interest.
- Special requirement.
- Budget.
- Follow-up date/instruction.
- Voice transcript.
- Voice language.
- Voice-note time and audio reference.
- Remarks/notes.
- Tags.

### 7.5 System-managed information

- Workspace, list, owner, source card, and uploader.
- Source type, such as normal upload, front/back upload, or demo.
- Created and updated times and users.
- Extraction confidence and field confidence.
- Needs-review flag and reasons.
- Duplicate status.
- Google Sheets row and sync status.
- Google Contacts resource and sync status.
- Team-member assignment.
- Saved contact display name.
- Soft-deletion time.

---

## 8. Main statuses and what they mean

### 8.1 Card statuses

| Status | Meaning |
|---|---|
| Staged | Uploaded to Pending but not yet approved for AI processing. |
| Queued | Waiting for the background processor. |
| Completed | Extraction finished and the card can be manually saved. |
| Requires review | An exception needs customer attention. |
| Saved | Converted or merged into a saved contact. |
| Failed | Upload type/size or another operation failed. |
| Skipped | Customer chose not to save it. |
| Skipped duplicate | Exact image or duplicate contact was intentionally skipped. |
| Deleted | Removed from normal use. |

### 8.2 Batch statuses

- Staged.
- Processing.
- Completed.
- Failed.
- Updated after a card is removed.

The batch also tracks total, completed, failed, review-required, and duplicate counts.

### 8.3 Contact review statuses

- Reviewed.
- Needs review, with reasons such as missing name, missing mobile, invalid mobile, invalid email, invalid website, or invalid office number.

### 8.4 Google statuses

- Not configured.
- Not connected.
- Active/connected.
- Pending.
- Synced.
- Failed.
- Disconnected.

### 8.5 Billing statuses

- Unpaid/trial placeholder with zero working allowance.
- Paid once.
- Active subscription.
- Past due.
- Halted.
- Paused.
- Cancelled.
- Completed.
- Expired.

### 8.6 Customer account statuses

- Active.
- Suspended.
- Pending deletion.
- Deleted.

A suspended, pending-deletion, or deleted workspace must immediately lose customer-app access even if a user session cookie still exists.

---

## 9. Internal administration console requirements

## 9.1 Admin authentication

1. Admin users are separate from customer users.
2. Every `/api/admin` operation must be protected on the backend.
3. The first super admin can be created from secure server environment values or a command-line setup script.
4. Admin login is rate-limited.
5. Incorrect login always returns a generic error.
6. An admin session expires after eight hours even if active.
7. It also expires after 30 minutes of inactivity.
8. Disabling an admin immediately removes their active sessions.
9. Admin login and operational actions are written to an immutable admin audit log.

## 9.2 Admin dashboard

Show these key figures:

- Total clients.
- New sign-ups in seven days.
- Activated clients.
- Active paid clients.
- Sign-up-to-paid percentage.
- Scans today in India time.
- Failed payments.
- Workspaces with exhausted usage.

Show the funnel:

1. Registered.
2. Activated/first scan.
3. Pricing viewed.
4. Checkout started.
5. Paid/plan activated.

Show attention queues:

- Registered but not activated.
- Activated or engaged but not paid.
- Payment failed.
- Usage exhausted.
- Suspended.
- Pending deletion.

Clicking a supported queue opens the Clients screen with the matching lifecycle filter.

## 9.3 Admin-led client onboarding

Administrators must be able to onboard a client without leaving the existing **Clients** area of the admin panel.

### Start onboarding

1. The Clients page has a clear **Add client** or **Onboard client** button.
2. Only an administrator with client-management permission can use it.
3. The administrator can save an unfinished onboarding as a draft and continue later.
4. Closing the screen must warn about unsaved changes.
5. The flow must use the same workspace, user, plan, and audit records as customer self-registration. It must not create a separate type of client account.

### Step 1 — Client and primary-contact details

Collect:

- Company or workspace name.
- Primary contact's full name.
- Business email address.
- Mobile/WhatsApp number, including country code.
- Optional exhibition or source name.
- Optional internal sales owner and internal note.

Before creating anything, check for an existing user or workspace with the same email, phone, or company details. If a likely match exists, show it and let the administrator open that client instead. Do not silently create duplicates or merge accounts.

### Step 2 — Access and invitation

1. Let the administrator choose email or WhatsApp as the invitation method when the channel is configured.
2. Send a secure, single-use account-claim link. The administrator must never see or choose the customer's permanent password.
3. The claim link must expire. The present email-verification period of 24 hours may be reused unless the product owner selects another period.
4. The client opens the link, verifies the address or phone, accepts the Terms and Privacy Policy, and creates a password when password access is needed.
5. The administrator can resend or revoke an outstanding invitation. Resending invalidates older links.
6. If message delivery fails, keep the onboarding record and show a retry action instead of creating a second client.
7. Google sign-in may be linked after the client claims the account. An administrator cannot grant Google Contacts or Sheets permission for the client.

### Step 3 — Workspace setup

The administrator can complete the normal workspace details on the client's behalf:

- Workspace/company name.
- Primary contact name.
- Phone number.
- First exhibition/contact-list name, when known.

If an exhibition is supplied, create it as the active list. The client can change it or add more lists later.

### Step 4 — Plan and credits

Offer two clearly separated choices:

1. **Client will pay:** send the client to the normal verified Razorpay checkout. The workspace remains unpaid until a genuine payment or webhook is verified.
2. **Admin-granted access:** an authorised administrator selects the plan, scan allowance, and validity period and provides a mandatory reason. This creates a ledger entry and admin audit entry, but never creates a fake payment record.

Optional extra credits can be granted only through the existing audited credit-adjustment action. The final summary must clearly show whether access came from payment or an administrator grant.

### Step 5 — Review and finish

Before finishing, show a summary of the client, primary user, invitation channel, workspace, first list, plan, credits, and access source.

Finishing the flow must:

- Create or complete one workspace and one primary customer user in one safe transaction.
- Record that the client was created by an administrator and identify that administrator.
- Send the invitation unless the administrator deliberately chooses **Save and send later**.
- Return to the new client's detail drawer with an onboarding checklist.
- Never mark the client paid unless a payment was verified.

### Onboarding status and follow-up

The Clients list and client-detail drawer must show these plain-language stages:

- Draft.
- Invitation not sent.
- Invitation sent.
- Invitation expired.
- Account claimed.
- Workspace setup incomplete.
- Ready but payment pending.
- Active through payment.
- Active through admin grant.

From the client-detail drawer, an authorised administrator can continue a draft, edit allowed setup details, resend/revoke the invitation, copy a fresh invitation link when policy permits, and view the time and result of each step. Every such action is audited.

The dashboard funnel must count administrator-created clients and customer-created clients consistently, while still allowing analytics to compare the two acquisition sources.

## 9.4 Clients list

The admin can:

- Search by workspace name, client ID, primary user name, email, or phone.
- Filter by lifecycle.
- Filter by account status.
- Filter by onboarding status and acquisition source: customer self-sign-up or admin-created.
- Use server-side pagination, 25 records per page by default and no more than 100.
- See client, primary user, onboarding stage, lifecycle, plan, subscription status, usage, last activity, and join date.
- Open the client-detail drawer.
- Use global search from the top bar.

## 9.5 Client detail drawer

Show:

- Workspace name and client ID.
- Account status, lifecycle, and plan badges.
- Account source, onboarding stage, invitation state, and an onboarding checklist.
- Primary contact, email, phone, user count, registration, and last activity.
- Scan usage, limit, remaining scans, billing mode, and subscription status.
- Last 100 usage-ledger entries.
- Last 100 product journey events.
- Last 50 payments.
- All users in the workspace.
- Safe Google connection information: status, email, connection time, last update/sync.
- Last 50 internal notes.

Never expose customer passwords, OAuth tokens, encryption values, payment secrets, or complete provider credentials.

Viewing a client is itself audited as PII access.

## 9.6 Admin client actions

### Continue onboarding

- Resume an unfinished onboarding from the client-detail drawer.
- Resend or revoke an invitation and correct allowed pre-claim details.
- Once the account is claimed, identity details follow the normal protected customer-update rules.
- All invitation and onboarding changes are audited.

### Adjust credits

- Add or remove scan credits.
- Quantity must be greater than zero.
- Removal cannot reduce the limit below scans already used.
- A reason is mandatory.
- The action updates customer usage, writes a ledger row, and writes an admin audit row.
- Administrator-granted credits unlock scanning for an otherwise unpaid workspace.

### Change plan

- Choose Monthly, Quarterly, or Annual.
- A reason is mandatory.
- Set the new base allowance plus purchased top-up balance.
- Mark the workspace as administrator-granted/active where needed.
- Write ledger and audit entries.

### Suspend and reactivate

- Suspension requires a reason and removes customer access immediately without deleting data.
- Reactivation returns the workspace to Active and clears a pending-deletion marker.
- Both actions are audited.

### Add internal note

- Note text is required.
- The note is visible only to administrators.
- Store the author and time.

### Cancel subscription

- A reason is mandatory.
- Ask Razorpay to cancel when a provider subscription exists.
- Update local subscription status even if the provider call fails, while recording the provider failure for operators.
- Audit the change.

### Disconnect Google

- Clear stored Google access and refresh tokens.
- Mark the connection disconnected.
- Do not delete any Google-side data.
- Audit the action.

### Initiate deletion

- A reason is mandatory.
- Mark the account Pending Deletion and record the start time.
- Block customer access immediately.
- The UI says permanent purge happens after 30 days; the rebuilt system needs an actual scheduled purge job to enforce this.
- Audit the action.

## 9.7 Admin analytics

Time ranges:

- Today.
- Last 7 days.
- Last 30 days.
- Last 90 days.

Show:

- New accounts and daily signup bar chart.
- Registered, first login, first scan, and signup-to-activation percentage.
- Pricing views, checkout starts, paid clients, and step-by-step conversion percentages.
- Active clients, cards scanned, exports, and Google connections.

Use Asia/Kolkata as the reporting timezone where daily grouping matters.

## 9.8 Admin payments

1. Show newest payments first.
2. Filter by paid, failed, pending, or refunded.
3. Paginate 25 per page.
4. Show client, provider payment ID, amount, plan, date, status, and provider.
5. Payment records must be created from verified payment and webhook paths, not from untrusted browser claims.

## 9.9 Admin activity/audit

Show newest admin actions first with:

- Time.
- Administrator.
- Client when relevant.
- Action.
- Reason.

The admin audit history is immutable in normal product flows.

## 9.10 Admin settings

Show plan definitions:

- Plan name.
- Price.
- Duration.
- Included scans.
- Status.

A super admin can:

- Create another super admin.
- Disable another admin.
- Reactivate a disabled admin.
- Never disable their own currently signed-in account.

---

## 10. Product analytics and audit events

The rebuilt app should record at least:

- Account created.
- Login success.
- First login.
- Pricing viewed.
- Plan selected, if used in reporting.
- Checkout started.
- Plan activated.
- Payment failed.
- Scan completed.
- Contact saved or merged.
- Excel export.
- CSV export.
- VCF export.
- Google connected.
- Google disconnected.
- Google Sheet created/synced.
- Google Contacts synced.
- Top-up purchased.
- Account deletion.

Milestone events such as first login and plan activation must use an idempotency key so a retried request does not create duplicate milestones.

Customer audit history and admin audit history are separate. Customer audits describe actions within one workspace; admin audits describe internal operator access and changes across clients.

---

## 11. Data storage and tenancy

### 11.1 Core records

The system needs durable records for:

- Organisations/workspaces.
- Users.
- Customer sessions.
- Event/contact lists.
- Upload batches.
- Card files.
- Contacts.
- Voice notes.
- Google connections.
- Google Sheet configurations.
- Sync records.
- Export jobs if exports are stored.
- Customer audit logs.
- Admin users.
- Admin sessions.
- Admin audit logs.
- Admin notes.
- Admin-led onboarding drafts, invitations, expiry/revocation state, and completion history.
- Usage ledger.
- Product events.
- Payments.
- Subscriptions, if subscription history is made fully authoritative.

### 11.2 Tenant isolation

- Every customer record must be linked to one workspace.
- A customer request must always check the signed-in user’s workspace.
- A user must never read or mutate another workspace by changing an ID in a URL.
- Cross-workspace access is allowed only to a successfully authenticated administrator through admin-only APIs.
- Internal integrity checks should reject contacts, lists, cards, users, or integrations linked across different workspaces.

### 11.3 Private file storage

- Card fronts, card backs, and voice recordings are private.
- They are not placed in the public web directory.
- File downloads require a valid customer session and matching workspace.
- Responses use private/no-store caching.
- Account deletion removes the private files.

---

## 12. Retention and deletion

- Default card-image retention is 90 days.
- Card front and back files are purged after the workspace retention period or when the card is deleted.
- The database can keep the card record after its image is purged for history and contact linkage.
- Voice audio remains while its related active card/contact and workspace remain, unless replaced/deleted.
- Saved contacts and normal customer audit records remain until deletion under the current product rules.
- Generated export files should be streamed immediately or removed within 30 days if temporarily stored.
- Google tokens are cleared when Google is disconnected or the account is deleted.
- Self-service account deletion is immediate in the current customer flow.
- Admin-initiated deletion is described as a 30-day pending-deletion process and therefore needs a separate scheduled purge workflow.
- Backups and legal retention exceptions must be defined for production rather than implied by UI copy.

---

## 13. Security requirements

The rebuild must include:

- HTTPS in production.
- HTTP-only, Secure, SameSite cookies in production.
- Signed session identifiers.
- Server-side sessions with expiry.
- CSRF protection for customer writes and export links.
- Equivalent CSRF protection for admin writes in the rebuilt system.
- Strong password hashing such as scrypt, Argon2id, or bcrypt.
- Constant-time password and signature comparison.
- Generic login and password-reset messages that do not expose whether an account exists.
- Rate limiting for registration, login, OTP, upload, voice, reprocess, and export operations.
- Google OAuth state validation.
- Razorpay signature and webhook verification.
- Encryption of Google access and refresh tokens at rest.
- Content Security Policy.
- Clickjacking protection.
- MIME-sniffing protection.
- Restricted camera and microphone permissions.
- Spreadsheet formula-injection protection.
- No secrets in the browser bundle or admin screens.
- Confirmation and reasons for destructive admin operations.
- Immutable admin audit history.
- Server-side file-path validation and private-file authorisation.
- No Google delete/trash operations.

---

## 14. Reliability and performance requirements

- Upload requests should return after durable storage and queue creation rather than waiting for every AI call.
- Queue work must survive page refreshes and normal server restarts when backed by durable state.
- Process cards in small controlled groups to avoid AI rate-limit spikes.
- One failed card must not stop the rest of a batch.
- One failed Google contact or sheet row must not stop all remaining records.
- Payment and webhook processing must be idempotent.
- A duplicate provider event must not reset usage or add credits twice.
- Search and filters should remain usable with large workspaces; move to true server-side pagination when contact volumes grow.
- Admin client listing and payments must use server-side pagination.
- Show loading, empty, success, and failure states for every network action.
- Do not auto-refresh while the user is editing or recording.
- Public pages should remain crawlable when JavaScript is unavailable.
- The health endpoint should report application and database availability.

---

## 15. PWA, offline, accessibility, and public web requirements

### 15.1 Progressive web app

- Provide a web-app manifest with Card2Leads name, branding colours, business/productivity category, standalone display, and portrait preference.
- Provide an Upload shortcut.
- Use a service worker for the application shell.
- Use network-first loading so deployments are not trapped behind a stale cached build.
- Never cache API calls.
- Never let the customer service worker capture the admin application.
- When offline, a previously cached shell may open, but scanning, AI, voice processing, billing, and sync still require internet.

### 15.2 Accessibility

- All form fields have visible labels.
- Buttons and icon-only controls have accessible names.
- Modals identify title and body and can close by Escape, backdrop, close button, or Cancel where safe.
- Status and error messages use appropriate live regions/roles.
- Keyboard users can navigate and submit forms.
- Focus returns to meaningful controls after modal actions.
- Colour is not the only indicator of review, failure, or sync status.
- Original-script content uses the correct language tag where known.

### 15.3 Public and legal pages

Provide stable public URLs for:

- `/privacy-policy`.
- `/terms`.
- `/contact`.
- Data Retention page.

The public site must have:

- Correct title and description.
- Canonical URL.
- Open Graph and social preview data.
- SoftwareApplication structured data.
- Robots and sitemap files.
- Clear operator identity and support contact.
- Accurate pricing and feature claims that match backend behaviour.

### 15.4 Visual design and layout

Use the detailed [Card2Leads Design System and Layout Guide](./CARD2LEADS_DESIGN_LAYOUT_GUIDE.md) as the visual source of truth for the rebuild.

The core rules are:

- Treat the customer/public application and the separate `admin-ui` console as two interfaces in one product family, not one combined panel.
- Share typography, spacing, neutral surfaces, status meanings, accessibility rules, and basic component patterns.
- Keep customer navigation navy with gold selection, customer actions navy with purple accents, and admin actions blue on a deeper navy operations shell.
- Replace the customer stylesheet's legacy near-duplicate purple, teal, blue, and hard-coded shades with the approved design tokens.
- Use a desktop sidebar and mobile bottom navigation for the customer app.
- Use a desktop operations sidebar and an off-canvas mobile menu for the admin console.
- Make card capture and review phone-friendly; make contacts, clients, payments, and analytics desktop-efficient.
- Show administrator-led onboarding as a five-step full-height drawer/page opened from Clients.
- Use record cards instead of compressed wide tables on narrow phones.
- Meet contrast, keyboard, focus, touch-size, zoom, and reduced-motion requirements.

---

## 16. External services and configuration

### Required for a production-quality deployment

- PostgreSQL database.
- Secure session secret.
- Separate encryption key for stored OAuth tokens.
- Public application base URL.
- HTTPS reverse proxy.
- Email provider such as Resend or SendGrid for verification and password reset.
- At least one AI card-extraction provider: Gemini or OpenAI.
- At least one voice transcription provider: Google Speech-to-Text or OpenAI.
- Google OAuth client for optional Sign-In, Contacts, and Sheets.
- Razorpay credentials, webhook secret, and recurring plan IDs for payments.
- WhatsApp Cloud API credentials and an approved OTP authentication template for WhatsApp login.

### Operational settings

- Application port and bind host.
- Proxy trust setting.
- Secure-cookie setting.
- Database SSL setting.
- AI provider order, models, second-pass mode, and concurrency.
- Voice provider, languages, and models.
- Session lifetime.
- Default phone country.
- Demo account email.
- Admin bootstrap credentials, removed after first successful creation.

---

## 17. Acceptance checklist for a from-scratch rebuild

The rebuilt app is functionally equivalent only when all of these pass.

### Authentication and setup

- Email registration requires terms acceptance and strong password.
- Verification is required before password login.
- Verification resend, forgot password, and reset work securely.
- Google sign-in opens existing accounts and creates new ones correctly.
- WhatsApp OTP limits, expiry, resend, and new-account behaviour work.
- Workspace setup requires name, company, and phone.
- Suspended and pending-deletion workspaces cannot use the customer app.

### Billing

- Unpaid normal users cannot start AI processing.
- Unpaid users can stage cards.
- All six plan purchase choices open Razorpay with the correct price and allowance.
- Only verified payments activate plans or credits.
- Top-up requires an active paid plan.
- Expired plans cannot use remaining base scans.
- Duplicate payment/webhook delivery does not double-credit.
- Demo account remains unlimited only when explicitly configured.

### Capture and processing

- Single camera capture, multi-file selection, drag/drop, and front/back pairing work.
- File count, type, per-file size, and batch size limits are enforced on both client and server.
- Pending and Read Now follow separate flows.
- Background queue respects concurrency and scan allowance.
- Queue resumes after credits are added.
- Exact image duplicates are skipped without a charge.
- Low-resolution images are not charged.
- Multilingual and rotated cards are handled.
- Front and back merge into one contact.

### Contact quality

- Extracted cards auto-save to the correct event.
- Missing fields save with a review flag instead of disappearing.
- A missing name can fall back to company.
- A missing mobile can fall back to another visible number.
- Duplicate mobile behaviour matches the selected action.
- Automatic duplicate merging fills blanks without overwriting existing values.
- City can infer state and update the saved contact name.
- Original-script and English fields remain separate.

### Voice

- Microphone permission, waveform, timer, 60-second stop, playback, delete, and re-record work.
- Transcription fallback works.
- The customer can correct transcript and structured fields.
- Single and bulk apply work, with extra bulk confirmation.
- Transcript reaches Remarks, exports, Google Sheets, and Google Contacts.

### Contacts, team, and outreach

- Search, filters, clear actions, compact/extended views, and selection work.
- Contact edit and soft delete work.
- Team add, assign, bulk assign, remove, and unassign work.
- Workspace message templates and catalogue are shared across devices.
- Single WhatsApp, single email, and step-by-step bulk WhatsApp work.
- Contacts without numbers are skipped and reported in bulk outreach.

### Exports and Google

- Excel, CSV, and VCF contain the same selected records.
- Current filters affect downloads when chosen.
- All 29 columns appear in Excel/CSV.
- VCF imports with correct phone, organisation, notes, and exhibition category.
- Google Sign-In never silently grants Contacts/Sheets permissions.
- Sheets uses file-limited scope, creates headers, appends/updates rows, and reports failures.
- Contacts requires event context, creates/uses labels, updates existing Google records, and reports failures.
- Disconnect clears local tokens without deleting Google-side data.

### Admin

- Admin session absolute and idle expiry work.
- Dashboard figures and funnel match source events.
- An authorised administrator can start, save, resume, and finish client onboarding from the Clients panel.
- Duplicate email/phone checks prevent accidental second accounts and show likely existing clients.
- A secure expiring invitation can be sent, resent, revoked, claimed once, and audited.
- Customer-paid and admin-granted access remain visibly separate; admin onboarding cannot fabricate a payment.
- The Clients list and detail drawer show onboarding stage, invitation status, acquisition source, and next action.
- Client search/filter/pagination and detail drawer work.
- Credits, plan change, suspend, reactivate, note, cancel, disconnect, and deletion actions are authorised, validated, and audited.
- Analytics ranges, payments, audit, plans, and admin-user controls work.
- Disabled admins lose all sessions.

### Visual design and responsive behaviour

- Customer and admin screens use the approved but distinct palettes from the design guide.
- No new component introduces an unapproved near-duplicate colour, spacing value, or corner radius.
- Customer desktop sidebar, mobile bottom navigation, and admin desktop/off-canvas navigation behave as specified.
- Upload, Review, Contacts, Account, Dashboard, Clients, and admin onboarding have tested desktop, tablet, and phone layouts.
- Customer pages have no page-level horizontal scroll on a 320-pixel-wide screen.
- Admin tables have a usable tablet/phone record-card or full-screen-detail alternative.
- Text contrast, visible focus, 44-pixel mobile targets, 200% zoom, status labels, and reduced motion pass accessibility checks.

### Security and retention

- Cross-workspace IDs cannot expose data.
- Private images/audio require the correct workspace session.
- CSRF, rate limits, OAuth state, payment signatures, and secure cookies are enforced.
- Card images purge after the configured retention period.
- Self-service account deletion removes active customer data and private files.
- Admin pending deletion has a tested 30-day purge job.

---

## 18. Decisions and inconsistencies to resolve before rebuilding

These are not theoretical suggestions; they are differences found in the current working repository.

### 18.1 Free trial versus pay-to-start — highest priority

- Public landing, pricing, FAQ/CTA, and Account copy say a user receives 20 free scans.
- The backend and tests enforce zero scans for a normal new account until payment.
- The demo account is the only unlimited exception.

**Recommended rebuild decision:** Keep pay-to-start and remove every “20 free scans” claim, or intentionally restore a real 20-scan trial everywhere. Do not ship both rules.

### 18.2 Google/VCF saved-name format

- Live code produces: `State code. Exhibition year. Person. Company. City`.
- Four automated tests expect an older format such as `[Exhibition year]. Person. City State`.

**Recommended rebuild decision:** Approve one format, update UI examples and tests, and use it consistently in preview, exports, VCF, Google Contacts, and WhatsApp import guidance.

### 18.3 Manual “Merge information” label

- Automatic duplicate merging is safe fill-blanks-only.
- In the manual duplicate modal, both “Update existing” and “Merge information” currently overwrite the existing record with reviewed fields.

**Recommended rebuild decision:** Make “Merge information” truly fill blank fields and append notes, or remove the separate choice.

### 18.4 Poor-quality and provider-failure routing

- Product comments and copy say poor-quality/failed cards go to Review without using credit.
- The only pre-check currently implemented is a below-300-pixel resolution check.
- Background auto-save accepts blank manual-review output, so an unreadable card can become a blank saved contact instead of remaining visibly in Review.
- When no AI provider is configured, the extraction function returns a manual result normally; the queue can still classify that call as billable even though no provider processed it.

**Recommended rebuild decision:** Treat low-quality, unconfigured-provider, and provider-failure results as non-billable `requires_review` cards and never auto-save a completely blank result.

### 18.5 Reprocess charging

- Initial successful OCR consumes a scan.
- Manual Reprocess runs OCR again without consuming another scan.

**Decision needed:** Keep reprocessing free as a customer-support promise, limit free retries, or charge each successful provider call.

### 18.6 Google Sheet rewrite versus “never deletes” promise

- The app promises that it never deletes Google data.
- If the expected header schema changes, current sync clears the Contacts worksheet range and rewrites it.

**Recommended rebuild decision:** Define whether clearing an app-created worksheet is allowed. If not, create a new versioned sheet or migrate columns without clearing customer-added data.

### 18.7 Admin subscription-cancellation wording

- Admin UI says the customer keeps access until the period ends.
- Backend currently calls Razorpay cancellation with immediate cancellation and locally marks the subscription cancelled.

**Recommended rebuild decision:** Either cancel at period end and keep access, or change the warning and access rule to say cancellation is immediate.

### 18.8 Admin 30-day deletion is not completed automatically

- Admin action marks Pending Deletion and says permanent purge occurs after 30 days.
- No scheduled hard-purge job is present in the current code.

**Recommended rebuild decision:** Build and monitor the purge job before promising the 30-day process.

### 18.9 Admin action note is not used for credit adjustment

- The credit-adjustment dialog accepts an optional internal note.
- The backend currently records the reason but ignores the separate note field.

**Recommended rebuild decision:** Store the note in admin notes and link it to the ledger/audit action, or remove the unused input.

### 18.10 Subscription history source of truth

- A subscriptions table exists in the schema.
- Current admin views mainly derive subscription state from organisation fields and do not maintain full subscription-table history.

**Recommended rebuild decision:** Make the subscriptions table authoritative and update it from every verified webhook event.

### 18.11 Usage ledger source of truth

- A usage ledger is written for scans, plan allocations, top-ups, and admin adjustments.
- Customer blocking still reads the organisation’s `scansUsed` and `scanLimit` counters.

**Recommended rebuild decision:** Either formally keep counter-as-authority with a reconciled audit ledger, or calculate balances from the ledger and run an audited migration.

### 18.12 Public legal/retention copy still contains pre-launch language

- Some pages say terms are starter pages and that retention details must be defined “before selling.”
- The app otherwise appears production-ready.

**Recommended rebuild decision:** Complete legal review, remove placeholder language, and align policies with actual deletion, backup, AI-provider, and Google practices.

---

## 19. Implemented backend capabilities not currently prominent in the main UI

These routes or functions exist but are not part of the primary four-screen customer journey:

- Health check for app/database monitoring.
- Demo-data loader that creates a sample exhibition and five contacts.
- Customer audit-log reader.
- Collection rename/update and explicit activation endpoints.
- Manual Google destination configuration endpoint.
- Legacy collection-management and dashboard renderers in the customer JavaScript that are no longer linked from navigation.
- Older account renderer replaced by the current combined Account/Billing renderer.

If the rebuild is intended to match only the currently reachable product, these may remain internal tools. If backward API compatibility matters, preserve them behind proper authorisation and tests.

---

## 20. Suggested build order

1. **Foundation:** workspace tenancy, database migrations, private storage, customer/admin authentication, sessions, and security.
2. **Onboarding and billing gate:** customer self-onboarding, admin-led client onboarding, secure invitations, workspace setup, plans, Razorpay verification/webhooks, usage authority, and demo exception.
3. **Lists and capture:** exhibitions, image preparation, front/back pairing, staging, and durable uploads.
4. **Processing:** queue, quality gate, exact-image duplicate protection, AI providers, normalisation, credit charging, and failure routing.
5. **Contacts:** auto-save, manual review, duplicate rules, search, filters, edit, delete, team assignment, and display-name derivation.
6. **Voice:** recording, transcription, structuring, correction, and single/bulk apply.
7. **Outreach and exports:** message templates, WhatsApp/email, Excel, CSV, and VCF.
8. **Google:** separate sign-in and feature OAuth, encrypted tokens, Sheets, Contacts, disconnect, and failure handling.
9. **Account and retention:** billing UI, top-ups, legal pages, card purge, Google disconnect, and self-service deletion.
10. **Admin:** dashboard, in-panel client onboarding and invitation management, existing-client actions, analytics, payments, audit, settings, and scheduled deletion.
11. **Hardening:** accessibility, PWA, performance, rate limits, monitoring, reconciliation, end-to-end tests, and resolution of every Section 18 decision.

---

## Appendix A — Current customer API groups

This is a rebuild-oriented capability map, not a requirement to preserve the exact URL names.

| Area | Capabilities |
|---|---|
| Health | Application/database health. |
| Authentication | Register, login, logout, email verify/resend, forgot/reset password, Google sign-in, WhatsApp OTP, mobile exchange, current user. |
| Billing | Start subscription, start/verify pay-once purchase, start/verify top-up, Razorpay webhook. |
| Workspace | Overview, onboarding, self-service deletion, customer event beacon. |
| Lists | Create, update, activate, and delete empty lists. |
| Uploads | Upload/store cards, stage cards, start pending processing. |
| Cards | List queue, protected front/back images, save, skip, save valid, reprocess, delete. |
| Voice | Transcribe, protected audio, apply, delete draft. |
| Contacts | List/search, update, assign, single delete, bulk delete. |
| Team | List, add, remove. |
| Messaging | Shared WhatsApp template/catalogue settings. |
| Exports | Excel, CSV, VCF. |
| Google | Connect/callback/disconnect, create/configure/sync Sheet, sync Contacts. |
| Audit/demo | Customer audit list and sample demo loader. |

## Appendix B — Current admin API groups

| Area | Capabilities |
|---|---|
| Admin auth | Login, logout, current admin. |
| Dashboard | KPIs, funnel, attention queues. |
| Client onboarding — new rebuild requirement | Draft/create a client, duplicate check, invite/resend/revoke, claim status, workspace setup, payment hand-off or audited admin grant, and onboarding completion. |
| Clients | Search/filter/paginate, detail, usage, journey, payments, users, Google, notes. |
| Operations | Credits, plan change, suspend, reactivate, add note, cancel subscription, disconnect Google, initiate deletion. |
| Analytics | Acquisition, activation, conversion, engagement by range. |
| Payments | Filtered, paginated provider payment records. |
| Audit | Paginated immutable admin activity. |
| Settings | Plan display and administrator management. |

---

## Final product definition

A rebuild is successful when a customer can self-register or be securely onboarded from the Clients admin panel, activate legitimate paid or explicitly admin-granted access, capture a large batch of event business cards quickly, let the system read and organise them safely in the background, correct exceptions, preserve multilingual and spoken context, assign leads, send personalised follow-ups, export or sync the right subset, and manage account data—while internal administrators can support the customer without crossing tenant boundaries or changing billing/data without a permanent audit trail.
