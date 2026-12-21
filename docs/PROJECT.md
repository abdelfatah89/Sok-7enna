# 🌿 Sok — Project Context & Handoff (`PROJECT.md`)

> **Purpose:** Give this file, along with the current application source, to any AI coding agent (Claude Code, ChatGPT, Codex, etc.) so it can continue developing **Sok** without repeating discoveries or contradicting established business decisions.
>
> **Updated:** 2026-12-19. **Current prototype:** Sok V11, with a later **inline SVG three-jute-sacks icon** refinement. **Product owner language:** Arabic; this handoff is English for portability. **Canonical business terms are Arabic** and should remain Arabic in the UI.
>
> **Important:** This is a comprehensive project handoff, not a certification that the application is production-ready. Decisions marked **OPEN / ASSUMPTION** must not be silently treated as confirmed requirements.

## 0. Read this first — non-negotiable context

**Sok (سوق) is a small, Arabic-first, RTL, mobile-friendly app for a Moroccan intermediary shop that receives and sells only bags of henna leaves (`أكياس أوراق الحناء`).** It is **not** a multi-product shop, a generic ERP, an ecommerce site, or a full accounting package.

The shop works through these actors:

- **Carrier / transporter (`الناقل`):** brings trips of henna bags from farmers; **the only financially settled supplier-side party**. The shop hands sale proceeds to the carrier.
- **Farmer (`الفلاح`):** identifies the origin/owner of the shipment; **reference only** for the shop. The shop does **not** pay farmers directly, maintain farmer financial balances, or confirm whether a carrier subsequently paid a farmer.
- **Customer (`الزبون`):** buys bags, potentially from **multiple shipments in a single invoice**; can pay partially, later, or in advance.
- **Shop worker:** records arrivals, invoices, receipts, carrier handoffs, corrections, and statements quickly, often on a phone.

**Critical commercial rules:**

1. One arrival workflow creates **one trip and one shipment per selected farmer**. Do not require pre-creating a shipment or use drag-and-drop assignment.
2. Inventory is counted in **bags**; sale value is determined by **weighed kilograms × price per kilogram** for every invoice line. A sale line records **shipment, bag count, weight, price/kg and amount**.
3. A single customer invoice may mix lines from **different shipments**. The shipment ledger shows only its own lines, even if they belong to shared invoices.
4. Never sell more bags than the shipment has available. Shipment stock and financial totals must derive from consistent records.
5. Customer collections and carrier settlements are **independent**. **Do NOT require customer payment before handing money to a carrier.**
6. **A shipment must be fully sold before initiating normal carrier settlement.** Settlement can be partial, capped by value remaining owed for that shipment, and may precede customer collections.
7. Track and distinguish **gross sale value**, **actual customer collections**, **customer debt**, **customer credit**, **cash handed to the carrier**, **carrier amount still owed**, and **amount given before corresponding collections**.
8. **A claim against a carrier is NOT cash received.** Editing/cancelling sales must never automatically invent a cash return entry. Only record cash returned when the shop actually received it.
9. Commissions are **postponed**; transport expenses are borne by the farmer and **are outside this version**. Do not add commission or transport-cost subsystems without a new explicit decision.
10. Preserve the original **Sok V5 visual identity**: navy/blue header, white/light backgrounds, generous rounded cards, large meaningful emoji/illustrations, straightforward navigation. **The owner explicitly rejected a Google Stitch-derived visual redesign.**
11. Keep the UX understandable by a beginner: visible clear actions, large editable numeric fields, no misleading cards-as-buttons, concise human-readable codes, correct Arabic RTL layout.
12. The current product is a **local browser demo** using `localStorage`, not a secure, multiuser, server-backed or production-approved accounting service.

## 1. Latest files and source-of-truth order

### Latest UI artifact

- **`Sok_V11_SVG.html`** (also supplied as `Sok_V11_مع_أيقونة_الشحنات_SVG.html`): most recent self-contained HTML. It **embeds a custom inline vector illustration of three tied brown jute sacks** as the shipment icon. No external SVG, fonts or network access needed for that icon.
- **`sok_shipment_sacks.svg`**: standalone version of the shipment icon. Its presence is optional because the SVG is inlined in the revised HTML.
- **`Sok_V11.html`**: original pre-SVG V11 single-file HTML. It implements the same business version but still uses the package/box emoji at shipment-related locations.
- **`Sok_V11.zip`**: original V11 **source project**, including `src/core.js`, `src/app.js`, `src/styles.css`, `src/index.html`, `build.js`, tests, screenshots, documentation and historical source versions. **The ZIP may predate the later SVG edit.** If rebuilding from it, port the SVG refinement into the source files rather than losing it.
- **`DECISIONS_V11.md`**: authoritative V11 decision/assumption ledger; includes explicit pending confirmations **B1–B11** (see section 12 here).

### Prior milestones

- **`Sok_demo_V5.html`** and `Sok_المواصفات_V5.md`: original preferred UI style / product foundations.
- **V6–V8:** experimental work, including Stitch-based designs; **not** the preferred design lineage.
- **`Sok_V5_Updated_V9.html`**, `Sok_V5_Updated_V9_Complete.zip`: multi-shipment invoice and carrier-settlement logic reapplied to V5's preferred appearance.
- **`Sok_V10.html`**, `Sok_V10.zip`: separated core and UI, formalized allocations and audits; had a critical carrier-return issue and numeric parsing issue identified during review.
- **`Sok_V11.html`**, `Sok_V11.zip`: fixes V10 issues and adds new UX / data-management features.

### For a new AI developer

1. Read **this file and `DECISIONS_V11.md`**.
2. Read the **latest SVG-modified HTML** for what the owner most recently saw and accepted.
3. Read **`Sok_V11.zip` source**, especially `src/core.js`, `src/app.js`, `src/styles.css`, `README.md`, tests and `docs/*`. The HTML is a built artifact; prefer maintaining source files, then rebuild.
4. Compare the ZIP build with the SVG-modified HTML **before modifying anything** to preserve the icon.
5. Do not migrate or rewrite existing persisted data casually. Preserve legacy IDs and test migrations.

**If files are not physically present in your environment, ask for their upload or locate them in the project; don't assume a sandbox path from the names in this document.**

## 2. User, context and product philosophy

- **Language:** Entire end-user interface should be in **Arabic RTL**; simple practical vocabulary familiar in Morocco. Use Moroccan dirham (`د.م`, MAD) and kilograms (`كغ`). Technical notes/code can be English.
- **Typical device:** Android phone, sometimes desktop; test narrow screens of ~320px and ~390px and desktop ~1440px. Keep numeric values legible and buttons easily tappable.
- **Experience:** Shop workers may be beginners. The interface must be obvious without lengthy instructions or training.
- **Visual identity:** V5-style navy/blue top bar, light white/blue surfaces, rounded panels, clear typography and large contextual symbols, not a dense professional ERP dashboard. Avoid unnecessary decoration or feature bloat.
- **Reliability:** Make corrections recoverable and auditable; never silently rearrange money, break shipment references, or generate false cash movements.
- **Design restraint:** Research competitors for useful practices, but reject generic multi-item checkout, complex farmer accounting, commissions, transport charges, heavyweight auth/backend work until separately scoped.

## 3. Definitions / domain glossary

| English concept | Preferred Arabic UI term | Explanation |
|---|---|---|
| Trip | `رحلة` | One carrier arrival event, date and set of farmer shipments. |
| Shipment / batch | `شحنة` | Farmer-specific group of henna bags received within a trip. Earlier source code often uses `batch` / `دفعة`. **Prefer `شحنة` in visible UI** to avoid confusion with monetary payment. |
| Shipment sales book / ledger | `دفتر` / `سجل الشحنة` | **A view of a shipment's sales**, not a separately numbered commercial entity by default. |
| Carrier | `ناقل` | Party the shop settles with for shipments. |
| Farmer | `فلاح` | Origin reference, NOT financial counterparty. |
| Customer | `زبون` | Buyer and receivable / possible credit holder. |
| Sale invoice | `فاتورة` | Contains one or several shipment lines. |
| Receipt / payment from customer | `تحصيل` / `قبض` | Actual receipt from customer. |
| Carrier handoff | `تسليم للناقل` / `تسوية` | Actual money given by shop to carrier. |
| Carrier return | `استرجاع نقدي من الناقل` | Actual money received back, NOT an accounting adjustment. |
| Claim on carrier | `مطالبة على الناقل` | Receivable due from a carrier, not cash. |
| Carrier offset | `خصم من مستحق` | Non-cash compensation between two shipments of the **same** carrier. |
| Waived claim | `شطب مطالبة` | Non-cash loss; **whether to allow is still open**. |
| Customer debt | `دين الزبون` | Invoice value not covered by allocated customer payments. |
| Customer credit | `رصيد دائن للزبون` | Actual received customer money not yet allocated to invoices or returned. |
| Cash overview | `ملخص الصندوق` | Summary of recorded cash movements; not an actual cash count. |

**Important terminology:** In Arabic, `دفعة` can refer to either a shipment/batch or a payment. Use `شحنة` consistently for stock and `تحصيل`/`تسليم` for financial movements.

## 4. Canonical daily workflows

### 4.1 Arriving trip (the primary inventory-entry flow)

`🚛 وصول رحلة جديدة → date → select an existing carrier (or create one) → select one or more farmers (or add new) → enter bags for EACH selected farmer → preview → confirm → create one trip + one shipment per farmer.`

- The trip has a date and carrier, and groups its farmer shipments.
- Each shipment gets its own stable internal ID, external code, farmer and bag quantity.
- The screen shows selected farmer cards and clear selection states. Numeric bag inputs must never truncate values; `−`/`+` controls should remain large enough for touch.
- Prevent duplicate farmer selection inside the same trip unless a future explicit workflow allows it.
- The sum of bags for the trip is computed from the shipments.
- No mandatory prior shipment creation; no shipment drag/drop.

### 4.2 Sale invoice (one or multiple shipments)

`🛒 New invoice → customer → date → add one or more shipment lines → each line: bags, total measured weight (kg), price/kg → instantly calculate each line and invoice total → preview → save.`

- **Line amount** = `weight in kg × price per kg`, rounded once to the smallest currency unit; invoice total is the sum of its lines.
- Bag count is an inventory quantity, while weight determines sale amount; they are not interchangeable.
- Each line points to exactly one shipment; duplicate shipment lines in one invoice are consolidated or refused with a helpful message (V11 refuses duplicates).
- No overselling, including while editing an existing invoice.
- A shipment's ledger dynamically shows **only invoice lines associated with that shipment** and includes customer, invoice number/date, bags, weight, price/kg, line amount, and collection allocated to the line.
- Prices can vary between lines/invoices.
- The **shop-wide default price per kg** prepopulates NEW lines only; worker can override per line. Show recent price for the shipment as a hint, not an automatic irreversible price change.
- A saved invoice may be corrected within financial safety constraints; never silently corrupt allocated customer money or carrier handoffs.

### 4.3 Customer payment / collections

- An invoice may be unpaid, partly paid or fully paid. Customers may pay independently of sale entry, including advance payment generating credit.
- V11 IMPLEMENTATION RULE (not yet explicitly owner-approved): apply money to the customer's **oldest open invoice first** (by date then code); within an invoice split proportionally across each shipment line's **remaining amount due**; optionally target a particular invoice first. Excess money remains customer credit.
- Allocate payments into durable allocation rows. **Do not retroactively recompute old splits just because an invoice changed.** If a correction releases allocation, record a reversal and move actual unallocated money to customer credit.
- Customer account displays purchases, actual payments, allocated amounts, remaining debt, refunds and credit separately.
- A payment can be voided/corrected with an audit trail; refunds are actual outgoing money, not negative sales.
- A customer invoice transfer is **separate** from editing the customer name. Current V11 moves previously allocated payments back into the **original payer's credit**, then assigns the invoice to the new customer. This policy is **OPEN** for confirmation.

### 4.4 Carrier settlement and claims

`🤝 Shipment sold out → carrier becomes eligible → hand over any amount up to the remaining gross-sale entitlement for that shipment, independent of customer receipts.`

- Carrier entitlement is based on **gross sales for the shipment** (adjusted for recorded carrier movements), **not** on how much customers have paid.
- Normal handoff only when sold bags equal received bags, and partial handoffs are allowed.
- Record actual cash handoffs as `pay`. Never infer that money was given merely from a settlement balance.
- Track gross sales, receipts, outstanding customer debts, money handed to carrier, still owed, and shop-financed advances.
- If a later invoice correction means the carrier has received more than the shipment's now-valid sale amount, display a **carrier claim**. **Do NOT automatically add a cash-return record**. Distinguish:
  - `return`: money the carrier really handed back, against an open claim;
  - `offset`: credit the claim against a different fully sold shipment of the same carrier, **no money changes hands**;
  - `waive`: give up a claim and report a loss, **no money changes hands** (feature implemented but owner approval pending).
- V11 currently considers a claim formally due only once shipment is sold out; before that, show excess held by carrier separately. **OPEN** whether to keep this timing.
- Farmer financial accounts, carrier-to-farmer payments, commissions and transport fees are outside scope.

### 4.5 Corrections, cancellations and historical records

- Prefer corrections with recorded reason and before/after preview; don't erase transaction history or misrepresent who got money.
- V11 operations use void flags / reversal records and an audit log rather than destructive deletion of financial records.
- Editing sale amount on a shipment with carrier funds needs a reason; calculate impact before save. Do not create fake cash to force invariants to balance.
- If an invoice has payments, release/reverse its allocations before voiding, so actual customer money becomes visible credit, not lost money.
- A trip's carrier may be changed only if there are **no live carrier financial entries** for any of its shipments; otherwise correct the entries first, with an audit trail.
- Renaming a person only changes display data, **not the underlying identity**. Do not “rename” one carrier/customer into a totally different person to move debts silently.
- Merge duplicates only after preview and explicit reason; preserve the losing record as an alias/merged record. In V11 merging farmers is unavailable.

## 5. Human-readable reference codes (chosen by owner)

The owner specifically rejected purely numeric titles and wants **short letters + digits so the item type is visible in the reference itself**.

| Entity | Display pattern | Example | Notes |
|---|---|---|---|
| Trip | `TR-n` | `TR-14` | Arriving trip. |
| Shipment | `SH-YYMMDD-Cxx-Fxx` | `SH-261217-C03-F12` | Date of arrival + carrier + farmer **in the code**. |
| Invoice | `IV-n` | `IV-38` | Numeric sequence; do not use as formal legal invoice number without fiscal verification. |
| Customer | `CU-n` | `CU-12` | Display with name in people lists. |
| Carrier | `Cxx` | `C03` | Display with name. |
| Farmer | `Fxx` | `F12` | Display with name. |
| Customer receipt | `RC-n` | `RC-56` | Actual customer payment. |
| Carrier handoff / carrier entry | `ST-n` | `ST-9` | Handoff/return/offset/waive distinguish by **type label**, not code alone. |
| Customer credit refund | `RF-n` | `RF-3` | Actual refund to customer. |
| Ledger / statement | associated entity code | `SH-...`, `TR-14` | Do not invent an independent number for a generated live view. |

**Shipment code policy in V11:** Generate on creation and **freeze** it, even when arrival date or carrier metadata is later corrected, because the old code may already appear in shared reports. Store actual corrected metadata separately and show it prominently. If identical `(date, carrier, farmer)` already exists, append `-2`, `-3`, etc. Codes are searchable and copyable. Preserve internal IDs such as `B101`, `T001`, `I001` as stable database links and support legacy-code search. A permanent sequence counter prevents recycling identifiers.

**UX note:** Full shipment codes are long on phones. Keep them copyable, allow wrapping, and show farmer, carrier and current date nearby. Do not collapse all entities into anonymous numbers.

## 6. Visual and interaction design — established direction

### 6.1 Preserve V5 styling

- Dark navy/blue header (`#172c51` family), light backgrounds, white rounded panels/cards, accessible contrasts, soft borders; occasional green for important positive actions.
- Big clear iconography: `🚛` trips, `👨‍🌾` farmers, `🧾` invoices, `💵` customer collection, `🤝` carrier settlement, `🌿` app brand.
- **Shipments:** use the **custom brown three-jute-sacks SVG icon**, not the generic cardboard package `📦` wherever feasible. It is vector and fully inline in the latest modified HTML. It should communicate sacks of henna leaves similar to real jute-bag reference photos. Preserve it across rebuilds and new screens; provide an accessible text label if meaningful.
- Arabic RTL, numbers and references isolated LTR to prevent bidirectional ordering issues.
- Keep the existing 8 visible tabs (home, arrival, trips/shipments, sales, collections, customers, carrier settlements, reports). V11 includes secondary screens for audit/settings/backups as appropriate.

### 6.2 Cards and buttons must look different

**This is a user-identified beginner usability problem.** Follow a mini visual language:

1. **Informational card:** calm border/background, no cursor or hover action; data is not itself a hidden button. Put explicit actions in a separate footer.
2. **Action button:** clearly raised or filled, an imperative text label (“تسجيل بيع”, “حفظ الفاتورة”, “تأكيد التسليم”), distinct states (focus/pressed/disabled), strong hierarchy and touch size.
3. **Selectable card/row:** visible checkbox/tick/radio affordance even before selection; selected state shows both a checkmark **and** border/background, not color alone.
4. **Navigation/detail action:** explicit “عرض التفاصيل” / “سجل الشحنة” text or arrow rather than a mystery clickable card.
5. **Destructive/corrective action:** visually distinct, reason and confirmation for financially sensitive operations.

Do not add multiple competing “primary” actions or hide basic tasks behind arbitrary gestures.

### 6.3 Numeric fields — screenshot-proven problem and fix

The owner showed an Android screenshot of arrival farmer selection where `20` was visibly clipped by an overly narrow bag quantity input. Requirements:

- Inputs must visibly hold practical bag quantities (including 3–5 digits, e.g., `99999`) without truncation; don't rely on a fragile fixed width.
- Keep `+` / `−` buttons comfortably large (~44–48px or more) and avoid shrinking the number field.
- Center digits and use LTR / tabular numerals inside Arabic UI; numeric phone keyboard (`inputmode=numeric` for bags, `decimal` for money/weight).
- Test phone widths ~320px and 390px; account for focus, keyboard, selection and layout re-rendering.
- Apply consistent input handling to **bags, kg weight, price/kg, collections and carrier amounts**, not arrival alone.
- Accept clear Moroccan and Arabic decimal formats without silently changing meaning; refuse ambiguous formats with messages.

### 6.4 Key screens

- Home: quick clear everyday actions, at-a-glance metrics, attention-needed items (unsettled completed shipments, older unpaid invoices, carrier claims, backup warning), global search and recent activity.
- Arrival: selectable farmer rows, bag steppers, preview of all entries and trip total, one save action.
- Sales: multiple shipment line picker, fast pricing/weight, line totals and sticky grand total with clear review/save.
- Collections: quick customer selection, outstanding invoices, amount, how payment will allocate, leftover credit.
- Carrier settlement: plain-language amounts and clear distinctions between handoff, return, offset, waive and outstanding claim.
- Reports: shipment, trip, customer, carrier and shop cash views; legible mobile and sharable WhatsApp-oriented text/image/print.

## 7. Prices and amount calculations

- Only one product: **henna leaves in sacks**. There is **one shop-wide default price per kg**, not automatic farm-specific or carrier-specific pricing.
- Configure the default price from settings or a shortcut in the sale form. It applies **only to future new invoice lines**.
- Every invoice line stores its actual price/kg. Worker may override; saved invoices do not change when default changes.
- V11 shows the last price used for a shipment as a **hint** and warns (non-blocking) if line price differs from the default by over **25%**. This threshold remains an assumption to approve or change.
- Monetary data in V11 uses **integer cents** (`amountC`, `priceKgC`), weight uses **integer grams** (`weightG`), bag counts integers. Calculate line cents approximately as `round(weightG × priceKgC / 1000)`, then sum line cents for invoice value; do not round each unit differently without explicit decision.
- Prevent zero/negative line values, impossible inventory, invalid dates, unsupported precision or out-of-range inputs.
- V11 `readNumber` recognizes Latin/Arabic/Persian digits, decimal comma/dot, properly grouped thousands separators, and **rejects ambiguous single separators followed by 3 digits** (e.g., `1,234`) instead of silently guessing. This policy is open for owner approval.

## 8. Data model and engineering in V11

The source code's core state resembles:

```js
{
  schema: 11,
  rev: 0,
  settings: {
    worker: '', lastBackupAt: null,
    defaultPriceKgC: null, priceHistory: [], demo: false
  },
  seq: {},
  farmers: [], carriers: [], customers: [],
  trips: [], batches: [],
  invoices: [], payments: [], allocations: [], refunds: [],
  handoffs: [], audit: []
}
```

Key record relations:

- `trips`: `{ id, date, carrierId }`.
- `batches`: `{ id, code, tripId, farmerId, bags, date }`; `code` is frozen human-readable shipment reference.
- `invoices`: `{ id, date, customerId, lines: [...], voided, ... }`.
- `invoice.lines`: `{ id, batchId, bags, weightG, priceKgC }`; line amounts are derived.
- `payments`: actual customer receipts `{ id, customerId, date, amountC, ... }`.
- `allocations`: immutable-ish rows `{ id, paymentId, invoiceId, lineId, amountC, date, ... }`, including negative reversal rows for corrections.
- `refunds`: actual money returned to customers, not invoice credit adjustments.
- `handoffs`: carrier ledger `{ id, batchId, carrierId, date, amountC, kind: 'pay'|'return'|'offset'|'waive', ... }`; offset also carries `fromBatchId`.
- `audit`: append-only descriptions and snapshots where appropriate.

Engineering rules:

- Keep **core business logic independent of the DOM** (`src/core.js`); UI in `src/app.js`, styling in `src/styles.css` and template in `src/index.html`.
- All state mutations should be validated transactionally via core `commit()` (clone → modify → `checkInvariants` → accept → audit). A failed validation leaves original state unchanged.
- Compute derived values from records (sold bags, receipts per shipment, debts, carrier balances). Avoid conflicting cached totals.
- Make internal entity IDs stable and never recycle identifiers; use display codes separately.
- Preserve previous versions' data via explicit, tested migrations; do not assume renamed people or changed codes can be used as primary keys.
- The built standalone HTML embeds CSS, core and UI for offline operation, but source should remain maintainable and testable.
- `localStorage` key in V11: `sok_v11`; previous backup `sok_v11_prev`; quarantine `sok_v11_quarantine`; legacy keys include `sok_v10`, `sok_henna_v9_v5style`, `sok_henna_demo_v5`. Migrated data is available **only when legacy and new files access the same browser storage origin**; opening a different file/origin does not guarantee automatic migration.
- V11 warns about storage failures/size and offers JSON export/import backup. Browser storage is **not** a durable database or synchronized backup.
- Cash summary currently represents **recorded movements** from payments, carrier cash handoffs/returns and customer refunds. It is **not** an actual cash count, bank balance or cash reconciliation; any unsupported payment modes need a separate design.

### Implementation interfaces discovered in V11

Core functions include `recordArrival`, `saveInvoice`, `planInvoice`, `recordPayment`, `planPayment`, `applyCredit`, `recordHandoff`, `recordCarrierReturn`, `offsetClaim`, `waiveClaim`, `voidHandoff`, `updatePerson`, `mergePeople`, `correctTrip`, `transferInvoice`, `setDefaultPrice`, `cashSummary`, `batchReport`, `tripReport`, `customerReport`, `carrierReport`, `migrate`, `readNumber`, `codeOf`, `search` and `checkInvariants`. Verify actual signatures in source before invoking.

## 9. Reporting and sharing

**Original required report types:** independent per-shipment sales statement and aggregate per-trip statement. **V11 additionally includes** customer account, carrier settlements and shop cash summary.

Shipment report should include arrival/shipment reference, farmer (reference only), carrier, bags received/sold/remaining, line-by-line sale date, customer, invoice ID, bags, weight, price/kg, line amount, allocated customer collections, outstanding collections, carrier handoffs, remaining due, advances and claims.

Trip report aggregates the associated shipments and makes clear which shipments are still selling, complete but unsettled, partly settled or fully settled. Customer report shows invoices, collections, debt and credit. Carrier report shows individual cash handoffs/returns and noncash offset/waiver entries separately. Cash report states it is a **recorded** cash-flow summary.

Sharing UX should support **WhatsApp-friendly text**, image/export and printing (PDF via browser print as applicable). Do not invent receipt confirmations; only show recorded actions. Financial statements should maintain consistent values between UI and export.

## 10. What changed across versions — known project history

| Version | Meaning / takeaway |
|---|---|
| V5 | Original owner's **preferred visual design**: blue/navy + white, rounded cards, big emoji, easy controls. |
| V6–V8 | Exploration including Stitch UI; important functional ideas but owner **did not want Stitch appearance**. |
| V9 | New multi-shipment invoices, per-line weight × kg price, stronger carrier settlement logic, based back on **V5 appearance**. Still a local demo. |
| V10 | More structured core, allocations/audit/UX improvements. Independent review discovered that adjusting an invoice after carrier settlement could incorrectly register a **carrier cash return** even when cash was not received; some localized numeric formats parsed wrongly. |
| V11 | Fixes false cash-return behavior using explicit claims vs cash, stricter number parser, stable human-readable references, people management, default price, buttons/cards distinction, wider numeric inputs, reporting/cash overview, home alerts, migrations and added tests. |
| V11 + SVG | **Most recently requested refinement:** integrate a three-jute-sacks vector icon for shipments directly into the single-file HTML, replacing generic `📦` at core shipment surfaces. Maintain this in later rebuilds. |

## 11. Testing, builds and deliverables

The V11 ZIP `README.md` documents **35 unit tests + 27 browser tests**, with `Playwright`, `axe-core` and `fast-check` as development tooling. These are *documented test cases/results*, not a guarantee of independent verification or production readiness. Read the bundled test report and rerun everything in the target environment.

Typical V11 source layout in ZIP:

```text
Sok_V11/
  README.md
  build.js
  package.json
  package-lock.json
  src/
    core.js
    app.js
    styles.css
    index.html
  tests/
    core.test.js
    v11.test.js
    e2e.test.js
    e2e_v11.test.js
    helpers.js
    fixtures/
  docs/
    ... review, decisions, implementation and tests ...
  screenshots/
  original/
    Sok_demo_V5.html
    Sok_V5_Updated_V9.html
    v10/
  Sok_V11.html
```

Developer workflow per V11 README:

```bash
npm install          # Development dependencies only
npm run test:unit    # Core/unit tests
npm test             # Build + complete tests
```

Before delivering updates:

1. Run core unit tests and regression tests in a real browser if available.
2. Test arrival with multiple farmers, a 5-digit bag input at narrow phone width, multi-shipment invoice, partial payment, advance customer credit, carrier handoff before customer collection, after-settlement invoice reduction, carrier claim, actual return, offset, void, merge, pricing and export.
3. Test migrations from V10 and earlier (especially false automatically recorded carrier returns), browser storage persistence and backup/restore.
4. Test phone widths **320/390px**, desktop **1440px**, touch controls, RTL/LTR codes and numeric input focus.
5. Ensure exported reports reconcile to core ledger and do not turn claims into cash.
6. Verify **the custom sacks SVG remains present in rebuilt HTML** and all shipment icon locations are visually consistent.
7. State which tests truly ran and which could not run. Do not fabricate test counts or model-council participation.

**Requested deliverable convention:** provide a standalone working HTML and a ZIP with source, docs and tests, plus screenshots if helpful. Preserve a known-good previous version. Provide concise changelog and test report.

## 12. OPEN V11 decisions — `DECISIONS_V11.md` B1–B11

These were explicitly flagged **“assumptions requiring owner approval”**. **Do not silently mark them as accepted**, even though many are currently implemented:

| ID | Current V11 behavior / assumption | Alternative or question |
|---|---|---|
| **B1** | Allow **waiving a carrier claim** with reason, recognized as shop loss. | Disable waiver; claim stays due until actual return or offset. **This was specifically asked of the owner at the end of the V11 review; no answer appears in the supplied conversation.** |
| **B2** | Require reason when editing a shipment's sales after giving its carrier money. | Optional reason (not advised by reviewer). |
| **B3** | Carrier claim is due only once shipment is **fully sold**; earlier excess is informational. | Claim arises immediately. |
| **B4** | On V10 migration, automatically created fake “return” entries become open claims. | Keep as unverified cash entries. |
| **B5** | Warn when per-line price differs > **25%** from shop default. | Adjust threshold. |
| **B6** | Block archiving a customer with debt/credit or a carrier with open settlement/claim. | Allow with warning. |
| **B7** | Block changing trip carrier once live financial entries exist. | Transfer entries with explicit audited correction. |
| **B8** | Freeze shipment reference after correcting date. | Generate new alias and retain old code. |
| **B9** | When transferring invoice to another customer, former payer's applied money becomes **former customer's credit**. | Reattribute payment together with invoice under explicit rules. |
| **B10** | Limits: 99,999 bags; 99,999 kg; 9,999.99 MAD/kg; 9,999,999.99 MAD amount. | Agree realistic domain limits. |
| **B11** | Reject `1,234` or `1.234` as ambiguous. | Interpret as grouping separator consistently. |

**Additional important implementation choice still worth discussing:** V11 auto-applies customer receipts to the **oldest invoice** and proportionally to each open shipment line. This was selected during technical review, but the owner's separate explicit approval is not recorded here. Explain it plainly in UI and do not change retroactive allocations silently.

**Other possible future policy topics:** How to handle actual bag returns / inventory corrections after settlement; multiple payment methods (cash/bank) and real till reconciliation; role-based access; legal invoice sequencing; privacy/security and cross-device synchronization; treatment of exceptional carrier disputes. These are **not approved requirements**.

## 13. Risks, production gaps and known cautions

- The current application is a **prototype using browser-local storage**; it has no secure user accounts, server persistence, synchronized devices, robust concurrent multiuser controls, permission policies or durable professional ledger. Don't describe it as production accounting software.
- `localStorage` may be cleared or partitioned; back up regularly. Migrations across `file://`/browser origins are not guaranteed automatically. Offer explicit JSON export/import.
- Audit logging in a client-only application is **not tamper-proof** or a substitute for formal books.
- Financial correctness after edits, reversals, multiple claims and merges needs continual regression tests and realistic cases, especially if claim-waiving logic remains enabled.
- Cash reporting is movements recorded in the app, **not an observed till balance**. Current code does not provide real bank/cash split if payment methods are not captured.
- A displayed invoice code such as `IV-38` is a **project reference**; whether it can be the legal invoice number requires independent local fiscal compliance review before issuance as an official tax document.
- Explicit refunds / return-to-stock after sale should not be improvised as deleting invoice lines if later settlements or physical stock movements are involved. Design separately if needed.
- V11 supports some correction workflows and older-data migrations, but no independent production-grade audit/reconciliation has been certified. Preserve historical data and test before real adoption.

## 14. Research, skills and AI development method requested by owner

The user repeatedly asked Claude Code to **review the actual code**, challenge assumptions, research useful enhancements and use specialist tools/skills to achieve higher quality. This is a **working process preference**:

- Discover existing **skills / slash commands / subagents / MCP tools** before choosing extra tooling.
- Consider `/llm-council` for independent product, UX, architecture, financial-integrity and QA critique **if actually installed**; if unavailable, conduct documented independent reviews and be candid that no true multiple-model council ran.
- Use appropriate **code-review, systematic debugging, frontend-design, accessibility, Playwright, property-based testing, data-integrity, backup/recovery** capabilities where available.
- Research trusted sources; **review plugin/skill source and permissions before installation**. Ask for consent before global installs, sensitive privileges or untrusted scripts.
- Have reviewers disagree when warranted; produce explicit rationale and tradeoffs, not false consensus or blind implementation.
- Categorize findings by **P0** data/financial correctness, **P1** daily usability and key product operations, **P2** nice-to-have improvements.
- Research additions such as global search, overdue alerts, filtered histories, simpler reports, backups, cash summary and more accessible forms, but **prioritize the smallest high-value set**, not feature count.
- Deliver tested functional HTML and source, not just visual mockups or speculative reports.
- Label test evidence accurately. Don't claim async/background completion or tests not executed.

## 15. Immediate next-step guidance for any AI

1. **Start with V11+SVG**, preserving the jute-sack icon and V5 look. Do not restart from Stitch.
2. Confirm whether the requested job is review, new feature, defect fix or production architecture. Treat existing business rules here as binding unless owner changes them.
3. For changes to carrier accounting, check the **B1 claim-waiver decision** first when it materially affects behavior. Keep claims distinct from cash under all circumstances.
4. Review outstanding **B1–B11** as assumptions; do not ask the owner to re-explain settled trip/invoice/settlement basics.
5. If developing, modify **source project**, rebuild the offline HTML, port/check SVG and run automated + browser regressions. Preserve data migration and independent ledger invariants.
6. Keep the result practical on phones: adequate input widths, separate visible buttons, readable codes, clear prompts and low typing effort.
7. Deliver a short `CHANGELOG`, targeted tests, standalone HTML, and updated ZIP/docs with accurate limitations.

## 16. One-paragraph context prompt for a new agent

> You are working on **Sok 🌿**, an Arabic RTL, mobile-first offline prototype for a Moroccan intermediary shop that receives **bags of henna leaves only**. Each carrier arrival creates a trip and a farmer-specific shipment per selected farmer; farmers are **references only** and the shop financially settles **only carriers**. Sales invoices can combine multiple shipment lines, each with **bags, measured kg, price/kg** and value; customer partial payments/credit are separate from carrier settlement. **A shipment is eligible for normal carrier handoff once all bags are sold, regardless of customer collections.** Never invent cash returned by a carrier when editing a sale; show open claims separately. Preserve **Sok V5's blue/white/navy rounded-card style**, clear touch-friendly controls, short typed reference codes (`TR-`, `SH-YYMMDD-Cxx-Fxx`, `IV-`, etc.), the **custom three-jute-sacks SVG** in the latest V11 HTML, and safe historical corrections. Start from V11 source/ZIP and this `PROJECT.md`, rerun tests, distinguish owner-approved rules from open `DECISIONS_V11.md` B1–B11 assumptions, and remember the app is still browser-`localStorage` demo, not production-grade accounting.

---

**Maintainer note:** When a decision is explicitly resolved by the owner, update this file **and** `DECISIONS_V11.md` (or the newer decision ledger). Keep a dated, concise changelog. Prefer verified implementation details from current source over earlier assistant descriptions, and never erase the history of why financial decisions were made.
