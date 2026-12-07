# Link Tree "My shows" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Link Tree client adds, edits and deletes upcoming shows from their client portal, and their Link Tree page shows them, with private addresses held back until the unlock time.

**Architecture:** Writes go through the existing `portalApi` function (token-checked, project-scoped) as new actions. A new public `linktreeShows` function returns a slug's shows, already split into upcoming/past and with locked private shows stripped of address and coordinates. The portal gets a "My shows" section; the band page fetches `linktreeShows` and falls back to its built-in example when there are none.

**Tech Stack:** Plain JS (browser + Node 22 Cloud Functions v2), Firebase RTDB + Storage (Admin SDK), Leaflet on the page, Node test scripts (`scripts/test-*.mjs`, fake DB like `test-portal-api.mjs`).

**Spec:** `docs/superpowers/specs/2026-12-07-linktree-my-shows-design.md`

## Global Constraints

- Ruben commits and pushes. Never run `git commit`/`git push`; "checkpoint" steps below mean: stop, all tests green, leave the change uncommitted.
- Never `firebase deploy` without asking. This build needs `database` (rules) and `functions` (`portalApi`, `linktreeShows`), in that order (rules first).
- Time zone for every date rule: `America/Los_Angeles`.
- `portal.html` has no `style.css` and no ionicons: inline SVG and its own styles only. Bump `client-portal.js?v=` in `portal.html` (`shows-20261207`).
- Admin popups: `CwrUI`, never `confirm`/`alert`/`prompt` (preflight fails on them, portal included).
- New RTDB paths are admin-only in `database.rules.json`; only the functions (Admin SDK) touch them for clients.
- External geocoder requests send a generic `User-Agent: CWR-linktree/1.0`, nothing about Ruben or the client.
- Out of scope (separate plan when a band buys): moving a sold page to its own static Cloudflare site; the $17/mo · $168/yr add-on is invoiced with the existing business documents, no price code changes.

## Review Focus

1. **A private show viewed one second before its unlock time** must return no `address`, `lat`, `lng`, or `mapsUrl`; one second after, it returns all of them. (Task 1 test `lockedPrivateHidesAddress`.)
2. **A show tonight** (date = today Pacific, 9 PM, viewed at 11:30 PM Pacific) is still "upcoming"; it moves to past at Pacific midnight, not UTC midnight. (Task 1 test `pacificDayBoundary`.)
3. **A past private show** never exposes its address, even after it unlocked (it was someone's home). (Task 1 test `pastPrivateNeverHasAddress`.)
4. **A portal token for client A editing a showId that belongs to client B** is refused and changes nothing. (Task 2 test `cannotEditOtherProjectsShow`.)
5. **An address the geocoder can't find** still saves the show; the page shows the address + Directions link without a map instead of failing. (Task 2 test `saveWithoutGeocode`; Task 4 handles missing `lat`.)

---

### Task 1: Show model + public `linktreeShows` function

**Files:**
- Create: `functions/linktree-shows.js`
- Modify: `functions/index.js` (next to `previewOpen`, ~line 1232)
- Modify: `database.rules.json` (add `linktreeSites`, `linktreeShows`, admin-only, same rule text as `agencyPreviews`)
- Test: `scripts/test-linktree-shows.mjs`

**Interfaces:**
- Produces (module exports of `functions/linktree-shows.js`):
  - `cleanShow(input, now) -> Show` throws `{status:400}` with a client-readable message on bad input.
    `Show = { id, title, venue, date:'YYYY-MM-DD', start:'HH:MM', doors:'HH:MM'|'', address, lat:number|null, lng:number|null, isPrivate:boolean, unlockAt:number|null, flyerUrl:'', note, link:'', createdAt, updatedAt }`.
    Limits: title/venue ≤ 80, address ≤ 160, note ≤ 120, link must be `https://` ≤ 300, `date` valid calendar day, `start` required, `unlockAt` required when `isPrivate` and must be ≤ the show's start time.
  - `pacificDay(ms) -> 'YYYY-MM-DD'` and `showStartMs(show) -> number` (Pacific wall time → epoch ms, DST-correct).
  - `publicView(shows: Show[], now) -> { upcoming: PublicShow[], past: PublicShow[] }`: upcoming = `date >= pacificDay(now)`, ascending by start, max 10; past = the rest, newest first, max 12. `PublicShow` = Show minus `createdAt/updatedAt`, plus `startMs`, `mapsUrl` (`https://www.google.com/maps/dir/?api=1&destination=<encoded address>`), and for private: `locked = now < unlockAt`. Locked or past private → `address`, `lat`, `lng`, `mapsUrl` removed.
  - `handle(db, body, now) -> { upcoming, past }`: `body.slug` must match `/^[a-z0-9][a-z0-9-]{1,58}$/`; looks up `linktreeSites/<slug>` → projectId; unknown slug → `{ upcoming: [], past: [] }` (not an error); reads `linktreeShows/<projectId>`.
- Data: `linktreeSites/<slug> = { projectId }`, `linktreeShows/<projectId>/<showId> = Show`.
- `exports.linktreeShows = onRequest(PUBLIC_JSON, jsonEndpoint((body) => linktreeShows.handle(admin.database(), body, Date.now())))`.

- [ ] **Step 1: Write failing tests** in `scripts/test-linktree-shows.mjs` (reuse the fake `db` from `test-portal-api.mjs`; `ok(cond, msg)` style). Cases, with `NOW = Date.UTC(2027,1,14,15,0,0)` (Feb 14 2027 7:00 AM Pacific):
  - `lockedPrivateHidesAddress`: private show Feb 14 19:00, `unlockAt = NOW + 1000` → at `NOW` `locked === true` and no `address/lat/lng/mapsUrl` keys; at `NOW + 1000` `locked === false` and `address` present.
  - `pacificDayBoundary`: show `date:'2027-02-13', start:'21:00'`; at `Date.UTC(2027,1,14,7,30)` (Feb 13 11:30 PM Pacific) it is in `upcoming`; at `Date.UTC(2027,1,14,8,0)` it is in `past`.
  - `pastPrivateNeverHasAddress`: private show dated Feb 1, `unlockAt` Feb 1 → in `past` without `address`.
  - `ordering`: 3 upcoming come back ascending; 14 past come back newest first, length 12.
  - `unknownSlug`: `handle(db, {slug:'nope'}, NOW)` → `{ upcoming: [], past: [] }`; `slug:'../x'` → throws status 400.
  - `cleanShowRejects`: missing title, `date:'2027-02-30'`, `link:'javascript:x'`, private without `unlockAt`, `unlockAt` after start → each throws status 400.
  - `rulesAdminOnly`: parse `database.rules.json`; `linktreeSites` and `linktreeShows` exist and their `.read` equals `agencyPreviews['.read']`.
- [ ] **Step 2: Run** `node scripts/test-linktree-shows.mjs` → fails (module missing).
- [ ] **Step 3: Implement** `functions/linktree-shows.js` per Interfaces. `showStartMs`: build the Pacific offset with `Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles', timeZoneName:'shortOffset'})` for that date (handles DST); no new dependencies.
- [ ] **Step 4: Wire** the export in `functions/index.js` and the two rules in `database.rules.json`.
- [ ] **Step 5: Run** `node scripts/test-linktree-shows.mjs` → all ✓; `node -e "require('./functions/index.js')"` from `functions/` is not required (needs secrets); instead `node --check functions/index.js functions/linktree-shows.js` → no output.
- [ ] **Step 6: Checkpoint.**

### Task 2: Portal API actions `listShows`, `saveShow`, `deleteShow`

**Files:**
- Modify: `functions/portal-api.js` (new actions before `throw new PortalError(400, "Unknown action.")`; header comment's action list)
- Modify: `functions/index.js:1226` (pass deps)
- Test: `scripts/test-portal-api.mjs` (new section)

**Interfaces:**
- Consumes: `cleanShow`, `publicView` from Task 1.
- Produces:
  - `handle(db, body, now, notify, deps)`; `deps = { geocode(address) -> Promise<{lat,lng}|null>, saveFlyer(projectId, showId, dataUrl) -> Promise<string url> }`. Missing deps → geocode returns null, flyer is refused with 400 "Flyer upload isn't available.".
  - Every show action first requires `ctx.hub.linktreeSlug` (non-empty) else `PortalError(403, "Shows aren't turned on for this project.")`.
  - `listShows {token}` → `{ shows: Show[] }` (full records incl. private addresses: it's the owner), ascending by start.
  - `saveShow {token, show, flyer?}` → `{ show }`. New when `show.id` empty (id = `db.ref(...).push().key`), else must already exist under `linktreeShows/<ctx.projectId>/` (404 otherwise). Geocodes when address changed. `flyer` is a `data:image/jpeg;base64,` string ≤ 600,000 chars; else 400. Max 40 shows per project (400 "You have 40 shows saved. Delete an old one first.").
  - `deleteShow {token, id}` → `{ deleted: id }`; 404 when not under this project.
  - In `functions/index.js`: `geocode` = Nominatim `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=` with `User-Agent: CWR-linktree/1.0`, 4 s timeout, null on any failure; `saveFlyer` = `admin.storage().bucket().file('linktreeFlyers/<projectId>/<showId>-<now>.jpg').save(buf, { contentType:'image/jpeg', metadata:{ metadata:{ firebaseStorageDownloadTokens: crypto.randomUUID() } } })`, returns the `https://firebasestorage.googleapis.com/v0/b/<bucket>/o/<encoded path>?alt=media&token=<uuid>` URL.

- [ ] **Step 1: Failing tests** in `test-portal-api.mjs`: give project A `linktreeSlug:'banda'`, project B none.
  - `showsOffWithoutSlug`: B's token `listShows` → 403.
  - `saveAndList`: A saves a public show with fake `geocode` returning `{lat:1,lng:2}` → `listShows` has it with `lat === 1`.
  - `saveWithoutGeocode`: geocode returns null → saved, `lat === null`.
  - `cannotEditOtherProjectsShow`: put a show under B's project id; A `saveShow` with that id → 404 and B's record unchanged; A `deleteShow` same id → 404.
  - `flyerChecks`: 700,000-char data URL → 400; `data:image/png` → 400; valid JPEG data URL with fake `saveFlyer` → `show.flyerUrl` is the fake URL.
  - `fortyCap`: 40 existing → 41st new save → 400.
- [ ] **Step 2: Run** `node scripts/test-portal-api.mjs` → new cases fail, old ones pass.
- [ ] **Step 3: Implement** the three actions and the `deps` parameter; add `linktreeSlug` to nothing private (it is public-safe, keep it in `publicHub`).
- [ ] **Step 4: Wire** `deps` in `functions/index.js` `exports.portalApi`.
- [ ] **Step 5: Run** `node scripts/test-portal-api.mjs` and `node scripts/test-linktree-shows.mjs` → all ✓.
- [ ] **Step 6: Checkpoint.**

### Task 3: Admin turns shows on for a project

**Files:**
- Modify: `index.html` (project hub editor: one text input `hub-linktree-slug`, label "Link Tree slug (turns on My shows)", next to `hub-client-repo-url`)
- Modify: `assets/js/agency-tools.js` (`buildHubWritePayload` keeps `linktreeSlug` ≤ 60, lowercase; `saveProjectHub` reads the input; editor open fills it; `saveProjectHubRecord` writes `linktreeSites/<slug> = { projectId }` best-effort like `agencyInstallPages`, and removes the old slug's entry when it changed)
- Modify: `index.html` `loadAdminBundle()` `agency-tools.js?v=` bump

**Interfaces:**
- Produces: `agencyProjects/<id>/linktreeSlug` (read by Task 2 via `ctx.hub`), `linktreeSites/<slug>` (read by Task 1).

- [ ] **Step 1:** Add the input and the payload field; an invalid slug (not `/^[a-z0-9][a-z0-9-]{1,58}$/`) shows `CwrUI.toast('Link Tree slug: lowercase letters, numbers and dashes only.', { tone: 'danger' })` and doesn't save.
- [ ] **Step 2: Verify** `npm run dev`, sign in to admin locally, open a project, set `loshijosdelvalle`, save; re-open the editor and the field still shows the slug. Do NOT touch production data beyond this one field on a test project; if only production exists, ask Ruben first.
- [ ] **Step 3: Run** `node scripts/preflight.mjs` → passes.
- [ ] **Step 4: Checkpoint.**

### Task 4: Portal "My shows" section

**Files:**
- Create: `assets/js/portal-shows.js` (section render + editor sheet + flyer resize; exposes `window.PortalShows = { renderSectionHtml(hub), mount(rootEl, portalApi) }`)
- Modify: `portal.html` (load `portal-shows.js?v=shows-20261207` before `client-portal.js`; bump `client-portal.js?v=shows-20261207`)
- Modify: `assets/js/client-portal.js` (where sections render, ~line 3780: when `project.linktreeSlug`, insert `PortalShows.renderSectionHtml(project)` and call `PortalShows.mount(el, portalApi)`)

**Interfaces:**
- Consumes: `portalApi('listShows'|'saveShow'|'deleteShow', fields)` from Task 2.
- Layout (phone first, matches the spec sketch): header "My shows" + "Add show" button; list rows = flyer thumb, title, `Fri Nov 13 · 6:30 PM`, venue or "Private · address unlocks <date time>", Edit / Delete. Editor sheet (`data-layer="modal"`): Event name, Venue, Date, Start time, Doors (optional), Address, "Private event" switch → "Show the address on" date+time (default: show day 9:00 AM), Note, Ticket/info link, Flyer (file input). Delete asks with `CwrUI.confirm({ title:'Delete this show?', tone:'danger' })` if `CwrUI` is loaded on the portal, otherwise an inline "Tap again to delete" second tap (the portal doesn't load admin-ui.js; check before choosing and use the inline pattern if absent).
- Flyer resize: `<canvas>` to max 1200 px long side, `toDataURL('image/jpeg', 0.8)`; if still > 600,000 chars, retry at 0.6, then refuse with an inline error.

- [ ] **Step 1:** Build `portal-shows.js`; Spanish/English not needed (portal is English).
- [ ] **Step 2: Verify locally** with `npm run dev` against a portal link for the test project (ask Ruben for one; don't mint links on production yourself): add a public show, a private show with a flyer, edit, delete. Screenshot at 375 px and 1280 px (puppeteer in scratchpad). No console errors.
- [ ] **Step 3: Run** `node scripts/preflight.mjs` → passes.
- [ ] **Step 4: Checkpoint.**

### Task 5: Band page reads live shows

**Files:**
- Create: `preview/loshijosdelvalle/shows.js` (`window.LhvShows.load(slug) -> Promise<{upcoming, past}>` calling `https://us-central1-portfolio-2578e.cloudfunctions.net/linktreeShows`; never throws, resolves `{upcoming:[],past:[]}` on error)
- Modify: `preview/loshijosdelvalle/app.js` (on load: if `upcoming.length`, render `upcoming[0]` into the existing show card in public or locked-private mode, hide the Example banner and the CWR-bar Public/Private switch; prepend `past` flyers to the rail; else keep today's demo untouched)
- Modify: `preview/loshijosdelvalle/index.html` (`<body data-shows-slug="loshijosdelvalle">`, load `shows.js` before `app.js`)

**Interfaces:**
- Consumes: `PublicShow` from Task 1 (`startMs`, `locked`, `unlockAt`, `lat/lng` possibly null, `mapsUrl`).
- Locked private: blurred map + lock + countdown to `unlockAt` (reuse `startPrivate`'s DOM, real target instead of the 30 s demo); when the countdown hits zero, call `load` again and render the unlocked show. Public: countdown strip to `startMs`. `lat == null`: hide `#map`, keep address + Directions.

- [ ] **Step 1:** Implement; keep the demo path byte-for-byte when there are no shows.
- [ ] **Step 2: Verify** with the local preview server (`npx wrangler dev --config cloudflare/previews/wrangler.jsonc --port 8790 --host loshijosdelvalle.rubenjimenez.dev`) and a stubbed `LhvShows.load` returning: one public show; one locked private show unlocking in 20 s (pin appears after); `lat:null`; empty → demo unchanged. Screenshots at 375 px.
- [ ] **Step 3: Run** `node scripts/preflight.mjs` → passes (preview checks included).
- [ ] **Step 4: Checkpoint**, then tell Ruben the deploy order: `firebase deploy --only database`, then `firebase deploy --only functions:portalApi,functions:linktreeShows`, then push.
