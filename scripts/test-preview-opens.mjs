#!/usr/bin/env node
/**
 * Prospect preview tracking (functions/preview-opens.js + the admin push text).
 * Run from the repo root:  node scripts/test-preview-opens.mjs
 *
 * Guards: only registered previews count; one push per visit (30-min gap), not
 * one per page view; bad slugs are refused; unknown pages count as "home".
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const P = require('../functions/preview-opens.js');
const A = require('../functions/admin-push.js');

let fails = 0;
const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fails += 1; };

// Tiny in-memory stand-in for admin.database(): once('value') + transaction().
function fakeDb(data) {
  const get = (path) => path.split('/').reduce((o, k) => (o == null ? undefined : o[k]), data);
  const set = (path, v) => {
    const keys = path.split('/'); let o = data;
    keys.slice(0, -1).forEach((k) => { o = o[k] = o[k] || {}; });
    o[keys[keys.length - 1]] = v;
  };
  const ref = (path) => ({
    child: (c) => ref(path + '/' + c),
    once: async () => ({ val: () => (get(path) === undefined ? null : get(path)) }),
    transaction: async (fn) => {
      const next = fn(get(path) === undefined ? null : JSON.parse(JSON.stringify(get(path))));
      set(path, next);
      return { committed: true, snapshot: { val: () => next } };
    },
  });
  return { data, ref };
}

const T0 = Date.UTC(2026, 11, 1, 18, 0, 0);
const MIN = 60 * 1000;
const db = fakeDb({ agencyPreviews: { 'fresno-indoor': { client: 'Fresno Indoor Soccer', prospectId: 'p1' } } });
const pushes = [];
const notify = (ev) => { pushes.push(ev); };

const r1 = await P.handle(db, { slug: 'fresno-indoor', page: 'home' }, T0, notify);
ok(r1.tracked && pushes.length === 1 && pushes[0].visits === 1, 'first open is tracked and pushes once');
await P.handle(db, { slug: 'fresno-indoor', page: 'pickup' }, T0 + 2 * MIN, notify);
await P.handle(db, { slug: 'fresno-indoor', page: 'links' }, T0 + 5 * MIN, notify);
let st = db.data.agencyPreviews['fresno-indoor'].stats;
ok(pushes.length === 1 && st.opens === 3 && st.visits === 1, 'more pages in the same visit count opens, no new push');
ok(st.pages.home === 1 && st.pages.pickup === 1 && st.pages.links === 1 && st.lastPage === 'links', 'pages are counted by name');
await P.handle(db, { slug: 'fresno-indoor', page: 'home' }, T0 + 5 * MIN + P.VISIT_GAP_MS + 1, notify);
st = db.data.agencyPreviews['fresno-indoor'].stats;
ok(pushes.length === 2 && pushes[1].visits === 2 && st.visits === 2, 'coming back after the gap is a new visit with a push');
ok(st.firstOpenedAt === T0, 'first-opened time is kept');

const r2 = await P.handle(db, { slug: 'not-registered', page: 'home' }, T0, notify);
ok(r2.tracked === false && !db.data.agencyPreviews['not-registered'] && pushes.length === 2, 'unregistered slugs are ignored and create nothing');

let threw = false;
try { await P.handle(db, { slug: '../agencyProspects', page: 'home' }, T0, notify); } catch (e) { threw = e.status === 400; }
ok(threw, 'a slug with path characters is refused');
ok(P.cleanInput({ slug: 'thank-you-hibachi', page: 'admin' }).page === 'home', 'an unknown page name counts as home');

const n1 = A.forPreviewOpen({ slug: 'fresno-indoor', client: 'Fresno Indoor Soccer', page: 'home', visits: 1 });
const n3 = A.forPreviewOpen({ slug: 'thank-you-hibachi', client: 'Thank You Hibachi', page: 'quote', visits: 3 });
ok(n1.type === 'previews' && n1.title === 'Fresno Indoor Soccer opened their preview', 'first-visit push text');
ok(n3.title === 'Thank You Hibachi is back · 3rd visit' && /quote flow/.test(n3.body), 'return-visit push text names the page');
ok(n1.url === '/admin?open=preview&id=fresno-indoor', 'the push opens Prospects in admin');
ok(A.TYPES.indexOf('previews') >= 0, 'previews has its own on/off switch');

if (fails) { console.error(`\n${fails} failed`); process.exit(1); }
console.log('\nAll preview-open tests passed.');
