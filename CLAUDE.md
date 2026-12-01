@~/Dev/Apps/blueprints/cwr-master-context.md
@~/Dev/Apps/blueprints/portfolio-security.md

## This project: rubenjimenez.dev (CWR's own site)

CWR's marketing site, plus the admin hub (pipeline CRM, DM inbox, blog/portfolio admin, bookings) and the client portal. **Legacy stack: plain HTML/CSS/JS. Don't hold it to the Expo rules.** A migration is planned but not scheduled.

### Stack in this repo
- **Hosting = Cloudflare Workers static assets** (Worker `rubenjimenez-dev`, `wrangler.jsonc`, free plan), deployed by **Workers Builds** from GitHub `Ruben-Jim/Portfolio`: `master` → production, other branches → preview URLs. `npm run build` → `scripts/build-site.mjs` copies ONLY the public files into `_site/` (gitignored), generates the route shells there, and copies `cloudflare/_headers` + `cloudflare/_redirects` to its root. Cloudflare serves only `_site/`; never the repo root (`functions/`, `scripts/`, rules and docs must stay private; preflight checks `wrangler.jsonc`). A new public page or asset folder goes in `PUBLIC` in `build-site.mjs`. Local: `npm run dev`. Routing: `/about` → 307 `/about/`, `/x.html` → 307 `/x`, unknown → `404.html` (404). Never `wrangler deploy` or touch DNS without asking.
- DNS is on Cloudflare (moved from Porkbun 2026-11-30; the domain is still registered at Porkbun). GitHub Pages is retired, and `firebase.json` has no `hosting` block: never add one, since `firebase deploy` would publish the repo root.
- Firebase project `portfolio-2578e`: Firestore (`firestore.rules`), RTDB (`database.rules.json`), and Storage (`storage.rules`)
- Cloud Functions (plain JS): `functions/index.js`, `dm-session.js`, `portal-api.js`, `inbound-leads.js`, `lead-match.js`, and the email templates. Email goes through Resend (`RESEND_SETUP.md`).
- The security model is the imported `portfolio-security.md`. **The README's admin section (`admin123`, open rules) is outdated.** Trust the security file.

### Traps (both have cost hours)
- **20 copies of one page shell** (`index.html` + `*/index.html`). Any markup or `?v=` cache-buster change must be applied to every copy in one scripted pass that checks each one matched. Find them with `grep -rl "script.js?v=" --include="*.html"`.
- **`/admin` is served by the root `index.html`, not `admin/index.html`.** If new markup returns null, check this first.
- `portal.html` is its own shell. It doesn't load `style.css` or ionicons, so use inline SVG there.
- **Admin JS is lazy-loaded.** Public pages don't load `agency-tools`, `post-builder`, `outreach-composer`, `prospects`, `ig-posts`, `blog-tiptap-editor`, `dm-migration`, `admin-push`, or html2pdf. `loadAdminBundle()` (inline in `index.html`, holding their `?v=`) loads them on `/admin` or at admin sign-in. A new admin-only script goes in that list, not in a `<script>` tag. Public code must `typeof`-guard any admin global.
- **Portfolio projects are full pages** at `/portfolio/<slug>/`. The popup's contents move into `#portfolio-project-page` (`openPortfolioProjectPage` in `script.js`); slugs come from `PortfolioDetailShared.projectPages`. One page file per public project (`portfolio/<slug>/index.html`) is generated: `npm run sync-projects` reads the live projects (run it after editing projects in admin; preflight only warns), and `npm run sync` rebuilds them from `scripts/data/portfolio-pages.json`. Never hand-edit those files.
- **The landing marquee is pre-rendered** into `index.html` by `sync-spa-shells.mjs` from `LANDING_MARQUEE_PROJECTS` in `script.js`. Edit that list, then re-run the sync. Thumbnails live in `assets/images/landing-marquee/` (480px).
- **Admin popups: never use the browser's `confirm()` / `alert()` / `prompt()`.** Use `window.CwrUI` (`assets/js/admin-ui.js`): `await CwrUI.confirm({ title, message, confirmLabel, tone: 'danger' })`, `CwrUI.choose`, `CwrUI.prompt`, and `CwrUI.toast(msg, { tone })`. Preflight fails on browser popups.
- **Admin overlays stack by layer, not by number.** Give a new drawer, modal or sheet root `data-layer="drawer|modal|modal-raised|confirm"` and no `z-index`. Variables are in `style.css` (`--z-drawer` … `--z-toast`). Floating buttons get `data-float` and hide while any overlay is open.

### Prospect previews (`/preview/<slug>/`)
- Website previews for prospects live in `preview/<slug>/` (home, one flow like `quote/` or `pickup/`, `links/`, `img/`, `og.jpg`). Read `preview/README.md` before adding one.
- They're standalone pages: no `style.css`/`script.js`, not part of the 20 shells, never in `sitemap.xml` and never linked from the public site. `/preview/` itself redirects home so there's no list of prospects.
- Every page has noindex (meta + the `/preview/*` header in `cloudflare/_headers`), OG tags with `og:image` at `https://rubenjimenez.dev/preview/<slug>/og.jpg`, and the shared CWR bar (`<body data-preview-client="…">` + `/preview/shared/preview-bar.js`). Preflight checks all three.
- Open tracking: preview-bar.js → public `previewOpen` function (`functions/preview-opens.js`) → `agencyPreviews/<slug>/stats` + an admin push per visit (type `previews`). Only slugs registered from a prospect card count. Test: `scripts/test-preview-opens.mjs`.
- A prospect who passes: delete their folder. One who signs: their real build lives elsewhere; redirect or delete the folder.

### Commands
- Local: `python3 -m http.server`, or `serve` with `serve.json`
- Tests: `node scripts/test-*.mjs` (9 suites)
- **Pre-push gate:** `.githooks/pre-push` runs `node scripts/preflight.mjs` (JS syntax, all shells in sync, tests, no secrets). Enable it on a fresh clone with `git config core.hooksPath .githooks`
- **Ask first:** any `firebase deploy` (follow the deploy order in the security file). The site goes live when Ruben pushes.

### Business
- Package prices are edited in the admin **Pricing** tab (`/agencyPricing/packagePrices`) and are live at once. After a change, run `node scripts/sync-prices.mjs` before pushing: it rewrites `llms.txt`, the shells and the code defaults, and preflight blocks the push until it has run. Never hand-type a package price; use a `{pkg_*}` token or `data-price-template` (`scripts/lib/prices.mjs`). A figure that isn't a package price goes in `scripts/price-allowlist.json`. Care-plan monthly prices are still fixed in `care-pricing.js`.
- Portfolio entry copy: follow `.cursor/rules/portfolio-scan.mdc` (plain business language)

### Kit store
- Template kits sold on `/kits/*` (shared checkout, Stripe Payment Element, auto GitHub invite). **Read `docs/KIT_STORE.md` before changing `kits/`, `assets/js/kits-catalog.js` or `functions/kit-store.js`.**
