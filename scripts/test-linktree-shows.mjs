#!/usr/bin/env node
/**
 * Link Tree "My shows" public view (functions/linktree-shows.js).
 *   node scripts/test-linktree-shows.mjs
 *
 * Guards: a private address never leaves the server before its unlock time
 * (or ever, once the show is past), shows move to "past" at Pacific midnight,
 * unknown slugs return nothing, bad input is refused, the data is admin-only.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { cleanShow, publicView, handle, pacificDay, showStartMs } = require('../functions/linktree-shows.js');

const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) process.exitCode = 1; };
const throws400 = (fn) => { try { fn(); return false; } catch (e) { return e && e.status === 400; } };

const NOW = Date.UTC(2027, 1, 14, 15, 0, 0); // Feb 14 2027, 7:00 AM Pacific
const base = (o) => Object.assign({ id: 's1', title: 'Show', venue: 'Venue', date: '2027-02-20', start: '20:00', doors: '', address: '1 Main St, Fresno, CA', lat: 36.7, lng: -119.7, isPrivate: false, unlockAt: null, flyerUrl: '', note: '', link: '', createdAt: 1, updatedAt: 1 }, o);
const SECRET = ['address', 'lat', 'lng', 'mapsUrl'];
const hasNone = (s) => SECRET.every((k) => !(k in s));

// pacificDay / showStartMs
ok(pacificDay(NOW) === '2027-02-14', 'pacificDay: 7 AM Pacific Feb 14');
ok(pacificDay(Date.UTC(2027, 1, 14, 7, 59)) === '2027-02-13', 'pacificDay: 11:59 PM Pacific is still the 13th');
ok(showStartMs({ date: '2027-02-14', start: '19:00' }) === Date.UTC(2027, 1, 15, 3, 0), 'showStartMs: PST offset -8');
ok(showStartMs({ date: '2027-07-11', start: '19:00' }) === Date.UTC(2027, 6, 12, 2, 0), 'showStartMs: PDT offset -7');

// lockedPrivateHidesAddress
{
  const unlockAt = NOW + 1000;
  const s = base({ isPrivate: true, date: '2027-02-14', start: '19:00', unlockAt });
  const before = publicView([s], NOW).upcoming[0];
  ok(before && before.locked === true && hasNone(before), 'lockedPrivateHidesAddress: locked before unlock, no address/lat/lng/mapsUrl');
  const after = publicView([s], unlockAt).upcoming[0];
  ok(after && after.locked === false && after.address === s.address && after.lat === 36.7 && /^https:\/\/www\.google\.com\/maps\/dir\//.test(after.mapsUrl), 'lockedPrivateHidesAddress: unlocked at unlockAt with address + mapsUrl');
}

// pacificDayBoundary
{
  const s = base({ date: '2027-02-13', start: '21:00' });
  ok(publicView([s], Date.UTC(2027, 1, 14, 7, 30)).upcoming.length === 1, 'pacificDayBoundary: 11:30 PM Pacific same day is upcoming');
  ok(publicView([s], Date.UTC(2027, 1, 14, 8, 0)).past.length === 1, 'pacificDayBoundary: Pacific midnight moves it to past');
}

// pastPrivateNeverHasAddress
{
  const s = base({ isPrivate: true, date: '2027-02-01', start: '19:00', unlockAt: Date.UTC(2027, 1, 1, 17) });
  const p = publicView([s], NOW).past[0];
  ok(p && hasNone(p), 'pastPrivateNeverHasAddress');
}

// public shows carry no createdAt/updatedAt, have startMs
{
  const u = publicView([base({})], NOW).upcoming[0];
  ok(!('createdAt' in u) && !('updatedAt' in u) && u.startMs === showStartMs(u) && u.locked === false, 'public show: startMs, no timestamps, not locked');
}

// ordering
{
  const up = ['2027-03-01', '2027-02-20', '2027-02-25'].map((d, i) => base({ id: 'u' + i, date: d }));
  const past = Array.from({ length: 14 }, (_, i) => base({ id: 'p' + i, date: '2027-01-' + String(i + 1).padStart(2, '0') }));
  const v = publicView(up.concat(past), NOW);
  ok(v.upcoming.map((s) => s.date).join() === '2027-02-20,2027-02-25,2027-03-01', 'ordering: upcoming ascending');
  ok(v.past.length === 12 && v.past[0].date === '2027-01-14' && v.past[11].date === '2027-01-03', 'ordering: past newest first, max 12');
}

// handle + unknownSlug
{
  const data = {
    linktreeSites: { banda: { projectId: 'P1' } },
    linktreeShows: { P1: { a: base({ id: 'a' }), b: base({ id: 'b', date: '2027-01-01' }) } },
  };
  const db = { ref: (p) => ({ once: async () => ({ val: () => p.split('/').reduce((o, k) => (o == null ? null : o[k] ?? null), data) }) }) };
  const r = await handle(db, { slug: 'banda' }, NOW);
  ok(r.upcoming.length === 1 && r.past.length === 1, 'handle: reads the slug\'s project shows');
  const none = await handle(db, { slug: 'nope' }, NOW);
  ok(none.upcoming.length === 0 && none.past.length === 0, 'unknownSlug: empty result');
  let bad = false;
  try { await handle(db, { slug: '../x' }, NOW); } catch (e) { bad = e.status === 400; }
  ok(bad, 'unknownSlug: malformed slug is a 400');
}

// cleanShowRejects + accepts
{
  const good = { title: 'En La Sierrona', venue: 'La Sierrona', date: '2027-02-20', start: '18:30', address: '364 S Lind Ave, Fresno, CA' };
  const s = cleanShow(good, NOW);
  ok(s.title === 'En La Sierrona' && s.isPrivate === false && s.unlockAt === null && s.lat === null && s.doors === '', 'cleanShow: accepts a minimal public show');
  ok(throws400(() => cleanShow(Object.assign({}, good, { title: '' }), NOW)), 'cleanShowRejects: missing title');
  ok(throws400(() => cleanShow(Object.assign({}, good, { date: '2027-02-30' }), NOW)), 'cleanShowRejects: impossible date');
  ok(throws400(() => cleanShow(Object.assign({}, good, { start: '25:00' }), NOW)), 'cleanShowRejects: bad start time');
  ok(throws400(() => cleanShow(Object.assign({}, good, { link: 'javascript:x' }), NOW)), 'cleanShowRejects: non-https link');
  ok(throws400(() => cleanShow(Object.assign({}, good, { isPrivate: true }), NOW)), 'cleanShowRejects: private without unlockAt');
  ok(throws400(() => cleanShow(Object.assign({}, good, { isPrivate: true, unlockAt: Date.UTC(2027, 1, 21, 12) }), NOW)), 'cleanShowRejects: unlockAt after start');
  const p = cleanShow(Object.assign({}, good, { isPrivate: true, unlockAt: Date.UTC(2027, 1, 20, 17) }), NOW);
  ok(p.isPrivate === true && p.unlockAt === Date.UTC(2027, 1, 20, 17), 'cleanShow: accepts a private show');
}

// rulesAdminOnly
{
  const rules = JSON.parse(fs.readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8')).rules;
  const admin = rules.agencyPreviews['.read'];
  ok(['linktreeSites', 'linktreeShows'].every((k) => rules[k] && rules[k]['.read'] === admin && rules[k]['.write'] === admin), 'rulesAdminOnly: linktreeSites + linktreeShows admin-only');
}
