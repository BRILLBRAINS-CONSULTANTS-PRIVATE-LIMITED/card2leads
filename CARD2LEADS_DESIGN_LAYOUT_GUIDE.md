# Card2Leads Design System and Layout Guide

**Purpose:** Define the visual design that should be used when Card2Leads is rebuilt.  
**Applies to:** The customer/public web application in `public/` and the separate operations console in `admin-ui/`.  
**Prepared on:** 19 August 2026  
**Related requirements:** `CARD2LEADS_WEB_APP_REQUIREMENTS.md`

---

## 1. Important product separation

Card2Leads has two different interfaces and they should remain separate:

1. **Customer application and public website** — used by customers to register, scan cards, review leads, manage contacts, export, sync, and manage billing.
2. **Admin operations console** — used only by Card2Leads staff to onboard and support clients, view operational data, manage plans, and perform audited actions.

They should look like members of the same product family, but they do not need to look identical. The customer application should feel friendly, guided, and capture-focused. The admin console should feel compact, dependable, and data-focused.

Do not combine customer and administrator navigation, sessions, pages, or service-worker caches.

---

## 2. What the current visual audit found

### Customer application

The current customer styling starts with a useful brand foundation:

- Dark navy navigation: `#1B2942`.
- Navy primary actions: `#223558`.
- Gold upgrade/active highlight: `#EDBE13`.
- Purple feature accent: `#6D4AEC`.
- White panels on a light grey application background.

However, later parts of the stylesheet contain several generations of design decisions. Purple appears as both `#6D4AEC` and the older `#8F63AA`; teal, blue, green, and beige alternatives are hard-coded in individual modules; controls use a mixture of 6, 8, 9, 12, and 16-pixel corners; and similar components have been restyled more than once.

### Admin console

The separate `admin-ui` folder has a more compact operations style:

- Deep navy sidebar: `#10192E`.
- Blue admin action colour: `#2F6BFF`.
- Light blue-grey page background: `#F4F6FB`.
- White panels, 12-pixel corners, compact tables, badges, drawers, and modals.

This is a good base for an admin tool. Its main weaknesses are low-contrast faint text in a few places, a very compressed mobile navigation pattern, and the absence of a designed client-onboarding workspace.

### Rebuild direction

Keep the recognisable colours, but replace one-off colour and spacing values with the token set below. New screens must use tokens rather than introducing near-duplicate shades.

---

## 3. Shared design principles

1. **One clear task per screen.** The main action must be obvious without making every button visually loud.
2. **Progressive disclosure.** Show the information needed for the current step; put uncommon and destructive actions behind a labelled menu or confirmation.
3. **Fast scanning.** Titles, statuses, counts, and next actions should be easy to understand while moving quickly through many cards or clients.
4. **Status must be explicit.** Use an icon or dot, a short label, and colour. Never depend on colour alone.
5. **Mobile capture first, desktop operations first.** Card capture must be excellent on a phone. Contact tables and admin operations must be excellent on a desktop.
6. **Calm surfaces.** Use borders and spacing before shadows. Reserve stronger elevation for menus, drawers, and modals.
7. **Safe actions.** Destructive actions use red only, never sit beside the primary action without spacing, and always explain the impact.
8. **Plain language.** Prefer “Cards waiting to be read” over internal queue terminology and “Send invitation again” over “Retrigger invite”.

---

## 4. Canonical colour system

### 4.1 Shared brand and neutral colours

| Token | Colour | Use |
|---|---|---|
| Brand navy | `#1B2942` | Customer navigation, public header/footer, brand anchors. |
| Deep navy | `#10192E` | Admin sidebar and strong dark surfaces. |
| Main text | `#172033` | Page titles and normal important text. |
| Secondary text | `#5A667A` | Descriptions and metadata. |
| Muted text | `#667085` | Helper text; do not use a lighter colour for required information. |
| Page background | `#F4F6FA` | Signed-in application background. |
| Surface | `#FFFFFF` | Cards, tables, drawers, modals, and inputs. |
| Muted surface | `#F8FAFC` | Table headers, subtle groups, hover backgrounds. |
| Divider/border | `#DFE5EA` | Default borders and separators. |
| Strong border | `#CBD5E1` | Inputs and controls needing stronger definition. |

### 4.2 Customer application colours

| Token | Colour | Use |
|---|---|---|
| Customer primary | `#223558` | Main customer action such as Read cards, Save, or Continue. |
| Customer primary hover | `#1A2A48` | Hover/pressed primary action. |
| Customer accent | `#6D4AEC` | Selected tabs, focus accents, numbered workflow steps, and feature emphasis. |
| Customer accent strong | `#5B37D8` | Accent hover/pressed state. |
| Customer accent soft | `#EEEAFE` | Selected rows, chips, and gentle feature backgrounds. |
| Upgrade gold | `#EDBE13` | Upgrade and paid-plan highlight only. |
| Gold text | `#3A2C05` | Text/icons on gold backgrounds. Never place white text on gold. |

Use navy for the main task and purple for selection/context. Gold should remain rare so upgrade and plan moments stay meaningful.

### 4.3 Admin console colours

| Token | Colour | Use |
|---|---|---|
| Admin primary | `#2F6BFF` | Add client, save, apply, and active admin navigation. |
| Admin primary hover | `#1F57E6` | Hover/pressed state. |
| Admin primary soft | `#EAF1FF` | Selection, focus halo, and informational panels. |
| Admin sidebar text | `#AAB7D0` | Inactive navigation on deep navy. |

The blue admin action colour deliberately tells staff they are in the internal console. Do not change customer primary buttons to admin blue.

### 4.4 Shared status colours

| Meaning | Foreground | Soft background | Examples |
|---|---|---|---|
| Success/active | `#137A4B` | `#E7F6EF` | Paid, synced, completed. |
| Warning/attention | `#946200` | `#FFF4D6` | Expiring, low credits, invitation pending. |
| Error/danger | `#B42318` | `#FEECE9` | Failed, suspended, delete. |
| Information | `#245CC5` | `#EAF1FF` | Processing, connected, admin information. |
| Review required | `#5B37D8` | `#EEEAFE` | Needs review or correction. |
| Neutral/inactive | `#5A667A` | `#EEF2F6` | Draft, not connected, skipped. |

Use the same meaning everywhere. Purple must not mean “success” on one screen and “failure” on another.

### 4.5 Contrast rules

- Normal text must have at least 4.5:1 contrast against its background.
- Large text and essential icons must have at least 3:1 contrast.
- Body text must not use the existing admin `#8A99B3` faint shade on white. That shade may be used only for non-essential decoration.
- White text is allowed on customer navy, customer purple, admin blue, red, and sufficiently dark green.
- Gold always uses dark brown/navy text.
- Soft status backgrounds always use their darker matching foreground.

---

## 5. Typography

Use one font stack in both applications:

`Inter, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`

| Style | Size/line height | Weight | Use |
|---|---|---:|---|
| Display | 40–48 / 1.1 | 650–700 | Public home hero only. |
| Page title | 24 / 1.25 | 650 | Main application page. |
| Section title | 18 / 1.35 | 650 | Major panel section. |
| Card title | 15–16 / 1.4 | 600 | Cards and drawers. |
| Body | 14 / 1.5 | 400 | Normal application copy. |
| Body small | 13 / 1.45 | 400 | Dense admin and contact metadata. |
| Label | 12–13 / 1.4 | 600 | Form and table labels. |
| Helper | 12 / 1.45 | 400 | Optional explanations. |

Do not use all-uppercase text for normal headings. Uppercase is acceptable for small table headings or small operational section labels with increased letter spacing.

---

## 6. Spacing, corners, and elevation

### Spacing scale

Use multiples from this scale: `4, 8, 12, 16, 24, 32, 40, 48, 64` pixels.

- Control internal gap: 8 pixels.
- Form-field gap: 16 pixels.
- Card internal padding: 16 or 24 pixels.
- Section gap: 24 or 32 pixels.
- Page side padding: 24 pixels desktop, 16 pixels tablet, 12–16 pixels phone.

### Corners

- Input/button: 8 pixels.
- Card/panel/table wrapper: 12 pixels.
- Drawer/modal: 16 pixels.
- Badge/chip/avatar: pill or circle where appropriate.

### Elevation

- Standard page card: border with no shadow or a very subtle shadow.
- Sticky bar/menu: low shadow.
- Drawer: medium left-facing shadow.
- Modal: high shadow on a darkened scrim.

Do not add a large shadow to every card. Too many shadows make data-heavy screens look noisy.

---

## 7. Shared application components

### Buttons

- Minimum touch height: 44 pixels on mobile and 40 pixels on desktop.
- **Primary:** solid customer navy or admin blue, depending on application.
- **Secondary:** white surface, strong border, main text.
- **Tertiary:** text/icon only for low-emphasis actions.
- **Danger:** white or danger-soft background with red text; solid red only for the final destructive confirmation.
- **Upgrade:** gold with dark text, customer application only.
- Keep one dominant primary button per panel or footer.
- Button labels should start with a verb: Add client, Read cards, Save contact, Send invitation.

### Form fields

- Show the label above the control; placeholders do not replace labels.
- Put optional/required information beside the label.
- Put helper and error messages below the control.
- Error state uses red border, icon, and message.
- Disable the submit button only while submitting or when the next action is impossible; explain why when useful.
- Preserve entered values after a server error.

### Cards and panels

- Use cards to group one subject, not every paragraph.
- Header contains title and optional secondary action.
- Footer contains the primary action when the card represents a step.
- Avoid nesting more than one card inside another.

### Tabs

- Use tabs only for equal views of the same subject, such as Scan/Pending or Pay once/Subscription.
- Active tab uses the application accent plus a clear underline or filled state.
- Tabs must remain keyboard accessible and horizontally scroll only when necessary.

### Tables

- Keep headers sticky in long desktop tables.
- Left-align words; right-align currency and numeric counts.
- Use a checkbox as the first column for selection and keep bulk actions in a visible selection bar.
- Keep the primary identity column visible when horizontal scrolling is unavoidable.
- Rows open the detail view, but row buttons and links remain independently usable.
- On phones, use readable record cards rather than squeezing a full admin table into the viewport.

### Status badges

- Badge = status dot/icon + short label + soft background.
- Use plain language: Invitation sent, Needs review, Payment failed.
- A tooltip may explain the status but must not contain essential information.

### Drawers and modals

- Use a drawer for viewing or editing a record while preserving list context.
- Use a modal for a short decision or destructive confirmation.
- Use a full page or full-height large drawer for a multi-step process such as client onboarding.
- Close button, title, and current focus must be predictable.
- Prevent background scroll while open and return focus to the opening control when closed.

### Feedback states

Every data area must have designed loading, empty, error, success, and permission-denied states. Skeletons should resemble the final layout. Empty states should explain what the user can do next.

---

## 8. Customer application shell

### Desktop and tablet landscape

- Use a 216–224 pixel dark navy sidebar.
- Keep the brand at the top, four main navigation items in the middle, and account/help information at the bottom.
- Gold marks the active navigation item; customer navy remains the main button colour.
- Main content has a compact 64-pixel sticky page header and a fluid content area capped at approximately 1,440 pixels.
- Page title and short context appear left; plan/usage and the main page action appear right.
- The sidebar may collapse to icons on medium widths, but icons must retain accessible labels/tooltips.

```text
┌──────────────────────┬─────────────────────────────────────────────────────┐
│ Card2Leads           │ Page title                         Usage  Main action │
│                      ├─────────────────────────────────────────────────────┤
│ ● Upload             │                                                     │
│   Review        3    │                 Page content                        │
│   Contacts           │                                                     │
│   Account            │                                                     │
│                      │                                                     │
│ Help / signed-in user│                                                     │
└──────────────────────┴─────────────────────────────────────────────────────┘
```

### Mobile

- Use a compact top bar with page title and only the most important contextual action.
- Use a fixed bottom navigation with Upload, Review, Contacts, and Account.
- Respect device safe areas.
- Do not put the user's name, upgrade action, and several icons into the same narrow top bar; move secondary items into Account or an overflow menu.
- Keep capture actions within comfortable thumb reach.
- No page-level horizontal scrolling.

```text
┌──────────────────────────────┐
│ Page title          Action   │
├──────────────────────────────┤
│                              │
│        Page content          │
│                              │
├──────────────────────────────┤
│ Upload  Review  Contacts  Me │
└──────────────────────────────┘
```

---

## 9. Customer screen layouts

### 9.1 Public home page

- Maximum content width: about 1,200 pixels.
- Header: brand, Features, How it works, Pricing, FAQ, and Sign in; Get started is the primary action.
- Hero: benefit-led copy on the left and product/card-capture illustration on the right.
- Follow with trust/benefit strip, three-step workflow, feature grid, Google integration, pricing, FAQ, final CTA, and legal footer.
- Use white and light purple surfaces with navy headings. Gold appears only for plan emphasis or a restrained highlight.
- On mobile, copy comes before illustration and pricing cards stack vertically.

### 9.2 Authentication and workspace setup

- Desktop: two-column card with a dark brand/benefit panel and a white form panel.
- Mobile: show only the compact brand header and form; do not keep a tall decorative panel above it.
- Keep Email, Google, and WhatsApp choices visually equal unless one is unavailable.
- Workspace setup uses a short step indicator and one-column form. Do not ask for billing inside the personal-details form.

### 9.3 Upload

- Top row: active exhibition selector, scans remaining, and Scan/Pending tabs.
- Wide screens: capture/upload workspace uses roughly two-thirds of the width; file summary, quality guidance, and allowance use the remaining third.
- Phone: camera action is first and full width, gallery/files second, then optional front/back pairing.
- Staged cards show thumbnail, front/back label, file state, replace/remove actions, and clear failure reason.
- Keep **Add to Pending** secondary and **Read cards now** primary.
- Processing progress remains visible if the user moves to another customer screen.

### 9.4 Review

- Header contains ready/processing/review counts and scan-limit information.
- Desktop card review: image preview on the left and editable fields on the right.
- Keep Save, Skip, Reprocess, and duplicate resolution in a sticky action footer.
- Put common fields first: name, company, designation, phone, email. Hide secondary address/language/system fields in expandable groups.
- Mobile stacks card image above form and keeps a safe sticky bottom action bar.
- Completion state summarises saved, merged, skipped, and review-required counts and offers Contacts or Upload as the next action.

### 9.5 Contacts and exports

- Show the four workflow actions as a clear sequence: select list, filter/select contacts, assign/message, export/sync.
- Keep search and common filters in one sticky/filter bar. Advanced filters may open in a drawer on narrow screens.
- A selected-row bar appears only when one or more contacts are selected.
- Desktop may use the compact/extended table views. The first identity column and final action column may be pinned.
- Phone uses contact cards showing name/company, phone, exhibition, assignee, sync/review status, and a single overflow menu.
- Export and Google sync live in one labelled menu, but WhatsApp/email actions remain separate because they start an outreach flow.

### 9.6 Account and billing

- Top card: customer identity, workspace, current plan, expiry/renewal, and usage meter.
- Main column: pay-once/subscription choices and extra credits.
- Secondary column: Google connection, WhatsApp message settings, legal links, and support.
- Put account deletion in a separate Danger zone at the bottom, never beside normal settings.

---

## 10. Admin console shell

The admin application keeps its own `admin-ui` shell and admin blue action colour.

### Desktop

- Fixed 232-pixel deep navy sidebar.
- Sticky 60–64 pixel top bar with page title, global client search, and signed-in admin menu.
- Main content width up to 1,280–1,440 pixels with 24-pixel padding.
- Dashboard and data screens use compact 12-pixel cards and tables.
- Show a visible **Admin** label beside the Card2Leads brand to prevent confusion with the customer app.

```text
┌───────────────────────┬────────────────────────────────────────────────────┐
│ Card2Leads · Admin    │ Clients     Search all clients…       Admin menu   │
│                       ├────────────────────────────────────────────────────┤
│ Dashboard             │ Page heading                         Add client    │
│ Clients               │ Filters / saved views                             │
│ Analytics             │                                                    │
│ Payments              │ Data table / dashboard / settings                 │
│ Activity              │                                                    │
│ Settings              │                                                    │
└───────────────────────┴────────────────────────────────────────────────────┘
```

### Tablet and phone

- Below 900 pixels, replace the current horizontally scrolling navigation with a menu button and an off-canvas navigation drawer.
- Client detail and onboarding drawers become full screen.
- KPI cards use two columns on tablet and one column on a narrow phone.
- Tables convert to record cards for essential tasks; secondary columns can be opened in detail.
- Keep destructive actions inside the record detail, not exposed as small buttons on every mobile row.

---

## 11. Admin screen layouts

### 11.1 Dashboard

- First row: total clients, new clients, active paid, conversion, scans today, and failed payments.
- Second row: onboarding/payment funnel on the left and attention queue on the right.
- Third row: recent high-priority activity and operational alerts.
- Every actionable number links to the correctly filtered Clients or Payments screen.

### 11.2 Clients

- Page header contains title, result count, and the primary **Add client** button.
- Next row contains global search, onboarding status, lifecycle, account status, acquisition source, plan, and Clear filters.
- Table columns: client/primary contact, onboarding stage, lifecycle, plan/payment, usage, last activity, joined, and row menu.
- Clicking a row opens the client-detail drawer; the row menu contains only common safe actions.
- Saved views may be added later for Invitation expired, Payment pending, Usage exhausted, and Pending deletion.

```text
┌───────────────────────────────────────────────────────────────────────────┐
│ Clients (248)                                                + Add client │
│ Search…  Onboarding ▾  Lifecycle ▾  Plan ▾  Source ▾  Clear               │
├───────────────────────────────────────────────────────────────────────────┤
│ Client       Onboarding      Plan/payment   Usage    Last active      ⋯    │
│ Acme Gems    Invite sent     Payment due    0/150    2 hours ago      ⋯    │
│ Nova Expo    Active          Annual         81/1500  8 minutes ago    ⋯    │
└───────────────────────────────────────────────────────────────────────────┘
```

### 11.3 Admin-led client onboarding

Use a full-height large drawer between 760 and 840 pixels wide on desktop and full screen on mobile.

The fixed header shows **Onboard client**, Draft/saved status, Close, and Help. A visible five-step indicator shows:

1. Client details.
2. Invitation.
3. Workspace.
4. Plan and credits.
5. Review.

The body contains one step at a time. The sticky footer contains Back, Save draft, and Continue/Finish. Do not place Finish before the review step.

When a duplicate may exist, stop progression and show matching clients in a comparison panel with **Open existing client**. Do not offer an automatic merge.

The plan step uses two clearly separated cards:

- **Client will pay** — normal Razorpay hand-off; status remains Payment pending.
- **Grant access internally** — permission check, plan/allowance/validity, mandatory reason, and a warning that no payment record will be created.

The final screen confirms account source, invite status, workspace/list, access source, and next action.

### 11.4 Client detail

- Keep the 720-pixel drawer pattern on desktop and full-screen drawer on mobile.
- Sticky header: client identity, ID, status badges, close.
- First card: onboarding checklist and next recommended action.
- Then show Overview, Usage, Journey, Payments, Users, Google, Internal notes, and Audit history.
- Primary safe action is visible. Less common or destructive actions live under **More actions**.
- Never use colour alone to distinguish paid, suspended, or pending deletion.

### 11.5 Analytics and payments

- Keep the time-range control in the page header.
- Charts must label axes and values and have a table/summary equivalent.
- Payment state uses the shared success/warning/danger meanings.
- Currency values are right-aligned and use Indian number formatting where appropriate.

### 11.6 Activity and settings

- Activity is an immutable, filterable timeline/table. Make actor, action, target, time, and reason visible.
- Settings separates Plans and Administrators into distinct sections or tabs.
- Administrator disable/reactivate actions show the impact and require confirmation.

---

## 12. Responsive breakpoints

Use content-driven layouts, with these shared reference points:

| Width | Expected behaviour |
|---:|---|
| 1,440+ | Maximum content width; do not keep stretching text and forms. |
| 1,180 | Four-card customer workflows may become two-by-two. |
| 1,024 | Customer sidebar may collapse; multi-column forms reduce. |
| 900 | Admin sidebar becomes an off-canvas drawer; admin two-column panels stack. |
| 760 | Customer mobile header/bottom navigation; drawers approach full screen. |
| 640 | Single-column forms/cards, full-width main actions, contact record cards. |

Do not create different behavior one pixel above and below a breakpoint without testing the intermediate width. Components should wrap naturally before text becomes unreadable.

---

## 13. Interaction and motion

- Normal hover/focus transitions: 120–180 milliseconds.
- Drawer/modal entrance: 180–240 milliseconds.
- Do not animate layout while someone is entering a form or reviewing a card.
- Processing animation must not imply completion before the server confirms it.
- Honour `prefers-reduced-motion` by disabling non-essential movement.
- Toasts stay long enough to read, do not cover the bottom mobile navigation, and provide a close action for errors.

---

## 14. Icons and imagery

- Use one consistent outline icon family at 16, 20, or 24 pixels.
- Icons support labels; they do not replace unfamiliar action text.
- Business-card thumbnails use a neutral frame and preserve the original aspect ratio.
- Public illustrations may be expressive, but signed-in workflow screens should prioritise the customer's own content.
- Admin pages should not use decorative illustrations except in empty states.

---

## 15. Accessibility and usability acceptance checks

- All text and meaningful icons pass the stated contrast targets.
- Keyboard focus is always visible and follows the visual order.
- Touch controls are at least 44 by 44 pixels on mobile.
- Zooming to 200% does not hide content or actions.
- Customer pages have no horizontal page scroll at 320 pixels wide.
- Admin data remains usable at 768 pixels and converts to cards/full-screen detail on narrow phones.
- Screen readers announce page titles, validation errors, processing changes, and modal/drawer titles.
- Statuses use words/icons as well as colour.
- Loading does not cause large layout jumps.
- Destructive confirmations name the client/contact/data being affected.
- The mobile bottom navigation and sticky action bars do not cover focused fields.

---

## 16. Implementation rules

1. Put shared tokens in a small common token file or generate the two application token blocks from one source.
2. Keep customer-only and admin-only component styles in their respective folders.
3. Replace repeated hard-coded colours with tokens during the rebuild; do not perform an unsafe blind search-and-replace in the current large customer stylesheet.
4. Build and document reusable Button, Field, Badge, Card, Table, Drawer, Modal, Tabs, Toast, Empty state, and Skeleton patterns.
5. Use visual regression screenshots for desktop, tablet, and phone sizes.
6. Test customer capture on actual iOS and Android browsers, not only a resized desktop browser.
7. Test the separate admin login, Clients list, client onboarding, client detail, and destructive confirmations independently from the customer app.
8. Version public assets and service-worker caches so a visual release does not leave customers on mixed old/new styles.

---

## 17. Design completion checklist

The design is ready for implementation when:

- Customer and admin applications are shown as separate page sets.
- The palette above is applied consistently without legacy near-duplicate shades.
- Desktop, tablet, and phone layouts exist for every primary screen.
- Admin-led client onboarding has all five designed steps and all exception states.
- Every feature has loading, empty, error, success, and permission states.
- Tables have a deliberate narrow-screen solution.
- Focus, contrast, touch size, and reduced-motion checks pass.
- Destructive, payment, Google permission, and account-invitation screens have reviewed copy.
- A component inventory and responsive visual regression set are included in the hand-off.
