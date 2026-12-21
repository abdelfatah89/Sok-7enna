# سوق · Sok V12

Arabic RTL shop ledger for a Moroccan henna-leaf intermediary. Open **index.html** directly in a modern browser. The page includes its own scripts, styles, fonts, icons, and illustrations. It works offline.

## نقل البيانات

افتح النسخة القديمة في المتصفح الذي كنت تستخدمه. من «المزيد» اختر «النسخة الاحتياطية» ثم «تنزيل نسخة احتياطية». افتح النسخة الجديدة واختر «المزيد» ثم «النسخة الاحتياطية» ثم «استرجاع ملف JSON». تأكد من الأرصدة وأعداد الشحنات قبل متابعة العمل.

The frontend saves to the browser under `sok_v12_modern_state_v1`. Moving the HTML file, switching browser profiles, or clearing site storage can make previous records unavailable. Export a JSON copy before moving. A confirmed import replaces the current records. The first launch in an empty profile opens sample data. Use one editing tab at a time.

## Development

The frontend uses React 19, strict TypeScript, Tailwind CSS 4, and additional CSS for the RTL dashboard and forms. PostCSS compiles Tailwind utilities. esbuild bundles the React entry point. To rebuild the standalone file, use Node.js 24 and npm from the project root.

```sh
npm ci
npm run build
```

The root `index.html` is generated. Make changes in `src`. Use `npm run typecheck` to check types separately.

- `main.tsx` handles navigation, modal selection, and UI updates.
- `Dashboard.tsx` and `Trend.tsx` show stock, sales, receipts, and settlement tasks. Click either legend entry to hide a series. Tap a day or use the arrow keys to inspect amounts.
- `Forms.tsx` handles arrivals, contacts, sales, payments, claims, and settlements.
- `src/pages/` contains the routed shipment, sales, finance, and report views and their shared record components.
- `Utilities.tsx` provides global search (press `/`), settings, and JSON backups.
- `core.ts` contains the V12 types, sample data, storage, and calculations.
- `main.css` imports Tailwind and the component styles. `polish.css` includes the motion and reduced-motion behavior.

## Supabase

Run `npm run build:hosted` to generate `hosted.html`. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in `.env` or in the build environment. The build also accepts their `NEXT_PUBLIC_` aliases. Serve the generated hosted page over HTTPS, or use localhost during development. `npm run build` continues to generate the offline `index.html`.

Apply the migrations in order to a Supabase development or staging database. Create Auth users and assign them to shops through `shop_members`. The hosted app opens at sign-in and reads and posts records for the selected shop. The offline and hosted builds have separate ledgers. See the [database guide](supabase/README.md) for V12 import and database checks.

## Vercel

Vercel serves the committed hosted build at `/`. The `/hosted.html` route also opens the hosted app, including existing invitation URLs on this domain. Run `npm run build:hosted` and commit the updated `hosted.html` when changing the hosted app. For new invitations, allow the production HTTPS URL with `?setup=invite` in Supabase Auth URL Configuration.

## Browser checks

Use a Python environment with Playwright installed. The default suite uses isolated, offline Chromium profiles.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
npm test
python3 tests/screenshots.py
```

To exercise the hosted frontend with an intercepted Supabase API, use the dedicated test origin before building again with your project settings.

```sh
SUPABASE_URL=https://sok-test.example SUPABASE_PUBLISHABLE_KEY=sb_publishable_test npm run build:hosted
python3 tests/hosted.py
```

The archived pages in `previous` supply compatibility tests. The latest build is always at the project root. The owner's original context is preserved in `docs/PROJECT.md`. License notices for the bundled Arabic and Latin fonts are in `src/fonts`.

