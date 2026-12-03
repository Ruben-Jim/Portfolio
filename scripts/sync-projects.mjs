#!/usr/bin/env node
/**
 * Project pages: one page file per public portfolio project at /portfolio/<slug>/.
 *
 *   npm run sync-projects        # read the live projects, write the snapshot + sitemap
 *   node scripts/sync-projects.mjs --check   # only report what's out of date (preflight uses this)
 *
 * Run it after adding, renaming or editing a project in Admin → Portfolio, then push.
 * Visitors always see the live data either way; the files are what Google and link
 * previews (iMessage, Instagram) read. Free: one public read, no sign-in.
 *
 * Writes scripts/data/portfolio-pages.json (the snapshot every build turns into
 * _site/portfolio/<slug>/index.html) and the project block in sitemap.xml. The page files
 * are not in the repo. Details: scripts/lib/project-pages.mjs.
 */
import { fetchProjects, snapshotFrom, readSnapshot, writeSnapshot, updateSitemap } from './lib/project-pages.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { reelFromProjects, readReel, writeReel, stampDemoReel } from './lib/demo-reel.mjs';

const check = process.argv.includes('--check');

let pages;
let reel;
try {
  const all = await fetchProjects();
  pages = snapshotFrom(all);
  // Admin → Portfolio → Live demos (home page Demo reel), from the same read.
  reel = reelFromProjects(all);
} catch (err) {
  console.error(`Could not read the live projects (${err && err.message}). Offline? Nothing changed.`);
  process.exit(check ? 0 : 1);
}
if (!pages.length) {
  console.error('The live project list is empty: not touching the page files.');
  process.exit(check ? 0 : 1);
}

const old = (readSnapshot() || {}).pages || [];
const oldBySlug = Object.fromEntries(old.map((p) => [p.slug, JSON.stringify(p)]));
const changed = new Set(pages.filter((p) => oldBySlug[p.slug] !== JSON.stringify(p)).map((p) => p.slug));
const gone = old.filter((p) => !pages.some((x) => x.slug === p.slug)).map((p) => p.slug);
const orderMoved = old.map((p) => p.slug).join() !== pages.map((p) => p.slug).join();

const reelChanged = JSON.stringify(readReel()) !== JSON.stringify(reel);
if (check) {
  if (reelChanged) console.log('! home page Live demos out of date: run npm run sync-projects and commit.');
  if (!changed.size && !gone.length && !orderMoved) { console.log('✓ project pages match the live projects'); process.exit(0); }
  const bits = [...changed].map((s) => (oldBySlug[s] ? 'changed ' : 'new ') + s).concat(gone.map((s) => 'removed ' + s));
  console.log(`! ${bits.length || 'order of'} project page(s) out of date: ${bits.slice(0, 6).join(', ') || 'grid order'}${bits.length > 6 ? ', …' : ''}`);
  console.log('  run npm run sync-projects, then commit the snapshot (Google sees the old text until then; visitors see the new).');
  process.exit(2);
}

writeSnapshot(pages);
if (reelChanged) {
  writeReel(reel);
  // Stamp the home page now too (the build does the same), so it's sync → commit → push.
  const indexPath = new URL('../index.html', import.meta.url);
  writeFileSync(indexPath, stampDemoReel(readFileSync(indexPath, 'utf8'), reel));
  console.log(`Live demos: ${reel.length ? reel.length + ' picked (' + reel.map((r) => r.title).join(', ') + ')' : 'none picked, the built-in images show'}. index.html updated: commit it with the snapshot.`);
}
const sitemap = updateSitemap(pages, undefined, changed);
console.log(`Project pages: snapshot of ${pages.length} saved${gone.length ? ` (${gone.length} removed: ${gone.join(', ')})` : ''}${sitemap ? ', sitemap updated' : ''}. The build makes the page files.`);
if (changed.size) console.log('Changed: ' + [...changed].join(', '));
