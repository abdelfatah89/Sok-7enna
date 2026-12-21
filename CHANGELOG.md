# Sok V12 interface update · 2026-12-20

- Kept the Arabic RTL interface, navy header, three-sack shipment symbol and local V12 storage format. Added a leaf wordmark, embedded fonts, original inline illustrations and a responsive dashboard.
- Added eight desktop destinations and actions, a compact phone navigation bar, global search, and direct access to ready shipments, debts and claims.
- Replaced fixed chart values with dated invoice and receipt totals for 7, 14 or 30 days. New demo data is relative to the device date. Existing V12 data is loaded as saved.
- Added a five-digit bag stepper, in-form contact creation, duplicate farmer and shipment checks, Arabic digit and decimal comma entry, and a running invoice total. Sales begin with blank quantities and no payment selected. Entering cash at sale creates a receipt linked by its note.
- Preserved the separate collection and carrier handoff workflows. The current demo keeps the V12 treatment of a noncash claim as a reduction in the shipment's remaining entitlement. It does not create a receipt.
- Added an import confirmation and visible storage error notice.

## Frontend design pass

- Grouped the three money figures and illustrated available stock with an original, embedded oasis scene. The stock action opens active shipments. The settlement action opens the carrier handoff form.
- Added independent chart series controls and day inspection with touch or arrow keys. At least one series stays visible.
- Streamlined mobile entry with compact date and weight fields, a running total, and add buttons below the shipment list. Kept the previous storage format and calculation code.
- Extended the offline tests with chart filtering, keyboard navigation, active stock and settlement shortcuts. The Chromium run passed at all eight widths. Touch gestures and the on-screen keyboard still need physical device testing.

## React frontend

- Migrated rendering and forms to React 19 and strict TypeScript. Tailwind 4 utilities provide responsive layout alongside the existing RTL theme. The production build still opens offline as one HTML file.
- Added line and paired bar views, direct links from dashboard figures, searchable lists, and browser history navigation. Form entry and chart changes respect reduced motion.
- Kept the original V12 local storage key. Added checks for malformed imports, archived backups, nested form cancellation, noncash claims and switching charts quickly.

## Running and rebuilding

Open the top-level index.html in a modern browser. The app runs offline. Data stays in the current browser and origin. Use the backup controls under المزيد before changing files, browsers or devices. Only import trusted V12 backups.

Edit the files under src, install dependencies with npm ci and run npm run build to regenerate the standalone page. The included WOFF2 fonts are Manrope and IBM Plex Sans Arabic, with licenses under src/fonts.

## Test report

The offline Chromium suite passed at 320, 390, 768, 901, 1024, 1141, 1280 and 1440 CSS pixels. It checks the nine main routes and four daily dialogs for horizontal overflow. The transaction scenario on a 320-pixel viewport checks a five-digit quantity, multi-farmer arrival, new contacts, duplicate prevention, decimal entry, stock limits, a two-shipment invoice, shipment detail, a partial carrier handoff before collection, customer payment and credit, receipt at sale, search, theme persistence, chart controls and JSON restore. A separate reload check compared the previous workspace V12 sample state with the state after opening this build on the same storage key. The records matched.

Reproduce the browser suite in a Python environment with Playwright installed.

    python -m playwright install chromium
    python tests/browser.py
    python tests/screenshots.py

## Limits

This is a browser-local prototype. No server sync, secure accounts or production accounting audit are included. Historical V12 invoices can have amounts marked paid without corresponding dated receipts. The chart uses actual receipt rows and does not invent missing historical rows. The finance overview retains the previous paid-plus-credit calculation. The app accepts up to two decimal places for weight and money, and uses the existing V12 record format. The open decisions in the project brief remain open.

The V11 source archive and test suite were unavailable. Legacy migrations, corrections, offsets, waiver and merge workflows from that project were outside this interface update. No physical Android or iOS devices were tested.
