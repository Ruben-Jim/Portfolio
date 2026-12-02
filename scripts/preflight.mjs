#!/usr/bin/env node
/**
 * Pre-push gate. Fast checks that never modify files; exit 1 blocks the push.
 *
 *   node scripts/preflight.mjs        (also runs from .githooks/pre-push)
 *
 * 1. JS syntax: every assets/js file parses (post-builder/ as ES modules).
 * 2. Page copies: no route shell / project page is tracked in git (the build makes
 *    them from index.html); builds _site/ and checks each built page carries
 *    index.html's ?v= cache-busters, the admin loader and the pre-rendered marquee.
 * 3. Tests: every scripts/test-*.mjs passes.
 * 4. Secrets: no service-account keys or private keys tracked in git.
 * 5. Popups: admin code uses the site's own dialogs (window.CwrUI), never the
 *    browser's confirm() / alert() / prompt().
 * 6. Prices: every typed package price in the files matches the live prices
 *    from the admin Pricing tab (run scripts/sync-prices.mjs after a change),
 *    and no package price is typed outside a marker (scripts/lib/prices.mjs).
 *    Offline, the live comparison is skipped with a warning.
 * 7. Guide PDFs: every client guide in assets/docs/projects/ has a PDF built
 *    from its current text and screenshots (scripts/build-guide-pdfs.mjs).
 * 8. Hosting: wrangler.jsonc serves ./_site (never the repo root), and
 *    build-site.mjs copies cloudflare/_headers + _redirects into it.
 */
import { projectPageFiles } from './lib/project-pages.mjs';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { adminDialogFiles, findNativeDialogsInFile } from './lib/native-dialogs.mjs';
import { fetchLive, loadPricing, loadI18nEn, staleFiles, unmarkedPrices, readAllowlist } from './lib/prices.mjs';
import { staleGuides } from './lib/guide-pdfs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const fail = (msg) => failures.push(msg);

// 1. JS syntax -------------------------------------------------------------
function checkSyntax(dir, asModule) {
  for (const name of readdirSync(join(ROOT, dir))) {
    if (!name.endsWith('.js') || name.endsWith('.min.js')) continue;
    const file = join(ROOT, dir, name);
    const args = asModule
      ? ['--input-type=module', '--check']
      : ['--check', file];
    const r = spawnSync(process.execPath, args, {
      input: asModule ? readFileSync(file) : undefined,
      encoding: 'utf8'
    });
    if (r.status !== 0) fail(`syntax: ${dir}/${name}\n${(r.stderr || '').split('\n').slice(0, 4).join('\n')}`);
  }
}
checkSyntax('assets/js', false);
checkSyntax('assets/js/post-builder', true);

// 2. Page copies --------------------------------------------------------------
// The route shells (about/, contact/, …) and project pages (portfolio/<slug>/) are made from
// index.html by the build, into _site/ only. Build it here and check what Cloudflare will serve.
const versions = (html) => new Set(html.match(/\.(?:js|css)\?v=[\w.-]+/g) || []);
const want = versions(readFileSync(join(ROOT, 'index.html'), 'utf8'));
// A copy in the repo is dead weight that drifts: fail if one is tracked again.
const committedCopies = spawnSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n')
  .filter((f) => f === '404.html' || /^[^/]+\/index\.html$|^portfolio\/[^/]+\/index\.html$/.test(f))
  .filter((f) => { try { return readFileSync(join(ROOT, f), 'utf8').includes('script.js?v=') || f === '404.html'; } catch { return false; } });
if (committedCopies.length) fail(`page copies are tracked in git (the build makes them; edit index.html only): ${committedCopies.slice(0, 5).join(', ')}${committedCopies.length > 5 ? ', …' : ''} — git rm them`);
const SITE = join(ROOT, '_site');
const built = spawnSync(process.execPath, [join(ROOT, 'scripts/build-site.mjs')], { cwd: ROOT, encoding: 'utf8' });
let shells = [];
let projectPages = [];
if (built.status !== 0) {
  fail(`npm run build failed:\n${(built.stdout + built.stderr).split('\n').filter((l) => /✗|Error/.test(l)).slice(0, 6).join('\n')}`);
} else {
  shells = readdirSync(SITE, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => join(d.name, 'index.html'))
    .filter((p) => { try { return readFileSync(join(SITE, p), 'utf8').includes('script.js?v='); } catch { return false; } });
  for (const shell of shells) {
    const html = readFileSync(join(SITE, shell), 'utf8');
    const missing = [...want].filter((v) => !versions(html).has(v));
    if (missing.length) fail(`built page out of sync: _site/${shell} (missing ${missing.slice(0, 3).join(', ')})`);
    if (!html.includes('window.loadAdminBundle = function')) fail(`built page missing admin loader: _site/${shell}`);
    if (!html.includes('data-marquee-ready="1"')) fail(`built page missing pre-rendered marquee: _site/${shell}`);
  }
  if (shells.length < 19) fail(`expected 19 route pages in _site/, found ${shells.length}`);
  projectPages = projectPageFiles(SITE);
  for (const page of projectPages) {
    const missing = [...want].filter((v) => !versions(readFileSync(join(SITE, page), 'utf8')).has(v));
    if (missing.length) fail(`built project page out of sync: _site/${page} (missing ${missing.slice(0, 3).join(', ')})`);
  }
}
// Admin edits not yet in the page files: a warning only (visitors see live data; Google lags).
{
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts/sync-projects.mjs'), '--check'], { cwd: ROOT, encoding: 'utf8' });
  if (r.status === 2) console.warn((r.stdout || '').trim().replace(/^/gm, '! preflight: '));
}

// 3. Tests -----------------------------------------------------------------
for (const name of readdirSync(join(ROOT, 'scripts')).filter((n) => /^test-.*\.mjs$/.test(n))) {
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts', name)], { cwd: ROOT, encoding: 'utf8' });
  if (r.status !== 0) fail(`test failed: ${name}\n${(r.stdout + r.stderr).split('\n').filter((l) => /✗|Error|FAIL/.test(l)).slice(0, 5).join('\n')}`);
}

// 4. Secrets ---------------------------------------------------------------
const tracked = spawnSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n');
for (const f of tracked) {
  if (/serviceAccount.*\.json$|-firebase-adminsdk-.*\.json$/i.test(f)) fail(`secret file tracked in git: ${f}`);
}
// Patterns are split so this file doesn't match its own scan.
const PEM_HEADER = '-----BEGIN ' + 'PRIVATE KEY-----';
const JSON_KEY_FIELD = '"private' + '_key":';
const keyHits = spawnSync('git', ['grep', '-l', '-I', '-e', PEM_HEADER, '-e', JSON_KEY_FIELD], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
if (keyHits) fail(`private key material tracked in git: ${keyHits.split('\n').join(', ')}`);

// ---------------------------------------------------------------------------
// 5. Popups: CwrUI.confirm / choose / prompt / toast instead of the browser's own.
for (const rel of adminDialogFiles(ROOT)) {
  for (const hit of findNativeDialogsInFile(ROOT, rel)) {
    fail(`browser popup: ${rel}:${hit.line} ${hit.call}() — use CwrUI (assets/js/admin-ui.js)`);
  }
}

// 6. Prices ----------------------------------------------------------------
const filePrices = await loadPricing();
const en = loadI18nEn();
for (const s of staleFiles(filePrices, en)) {
  fail(`price copy out of date: ${s.file}:${s.line} — run node scripts/sync-prices.mjs\n has:  ${s.has}\n want: ${s.want}`);
}
for (const h of unmarkedPrices(filePrices, en, readAllowlist())) {
  fail(`package price typed without a marker: ${h.file}:${h.line} ${h.figure} — use a {pkg_*} token or data-price-template, or add it to scripts/price-allowlist.json if it isn't a package price\n ${h.text}`);
}
let pricesNote = 'prices match the live prices';
try {
  const behind = (await loadPricing((await fetchLive()) || {})).PP.filesBehind();
  if (behind.length) {
    fail('the site files still show old package prices: ' + behind.map((b) => `${b.name} ${b.files} (live: ${b.live})`).join(', ') +
      '\n run node scripts/sync-prices.mjs, then commit the changed files');
  }
} catch (err) {
  pricesNote = 'live prices not checked (offline?)';
  console.warn(`! preflight: could not read the live prices (${err && err.message}); the typed copies were checked against care-pricing.js only.`);
}

// 7. Guide PDFs --------------------------------------------------------------
for (const g of staleGuides(ROOT)) {
  fail(`guide PDF out of date: ${g.md} (${g.reason}) — run node scripts/build-guide-pdfs.mjs, then commit the PDFs`);
}

// 8. Hosting: Cloudflare serves exactly _site/, with _headers and _redirects. --
{
  let cfg = null;
  try {
    // JSONC: drop // and /* */ comments (outside strings) and trailing commas.
    const raw = readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8')
      .replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, str) => str || '')
      .replace(/,(\s*[}\]])/g, '$1');
    cfg = JSON.parse(raw);
  } catch (err) {
    fail(`wrangler.jsonc missing or unreadable: ${err && err.message}`);
  }
  if (cfg) {
    const dir = String((cfg.assets && cfg.assets.directory) || '').replace(/^\.\//, '').replace(/\/+$/, '');
    if (dir !== '_site') fail(`wrangler.jsonc assets.directory is "${cfg.assets && cfg.assets.directory}" — it must be ./_site (never the repo root)`);
    if (cfg.main) fail('wrangler.jsonc has "main": this site is assets-only; a Worker script needs a security review first');
  }
  const build = readFileSync(join(ROOT, 'scripts/build-site.mjs'), 'utf8');
  for (const name of ['_headers', '_redirects']) {
    try { readFileSync(join(ROOT, 'cloudflare', name), 'utf8'); } catch { fail(`cloudflare/${name} missing: _site/ would be built without it`); }
    if (!build.includes(`'${name}'`)) fail(`scripts/build-site.mjs no longer copies cloudflare/${name} into _site/`);
  }
}

// 9. Previews: https://<slug>.rubenjimenez.dev (cwr-previews Worker) stay out of search,
//    carry the link card + CWR bar, and the Worker config lists exactly the preview folders.
{
  const { listPreviews, slugProblem, previewUrl } = await import('./lib/previews.mjs');
  const { previewsConfig } = await import('./build-previews.mjs');
  const slugs = listPreviews(ROOT);
  for (const slug of slugs) {
    const problem = slugProblem(slug);
    if (problem) fail(`preview/${slug}: bad subdomain name (${problem})`);
    const pages = [];
    (function walk(dir) {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (name === 'index.html') pages.push(full);
      }
    })(join(ROOT, 'preview', slug));
    for (const file of pages) {
      const rel = file.slice(ROOT.length + 1);
      const html = readFileSync(file, 'utf8');
      if (!/<meta name="robots" content="noindex/.test(html)) fail(`${rel}: missing <meta name="robots" content="noindex, nofollow">`);
      if (!html.includes(`property="og:image" content="${previewUrl(slug)}og.jpg"`)) fail(`${rel}: og:image must be ${previewUrl(slug)}og.jpg`);
      if (!html.includes('src="/shared/preview-bar.js"') || !html.includes('data-preview-client=')) fail(`${rel}: missing the CodeWithRuben preview bar (data-preview-client + /shared/preview-bar.js)`);
      if (html.includes('/preview/')) fail(`${rel}: still links to /preview/… (pages live at the subdomain root now)`);
    }
    try { statSync(join(ROOT, 'preview', slug, 'og.jpg')); } catch { fail(`preview/${slug}/og.jpg missing (1200×630 link card)`); }
  }
  let cfg = '';
  try { cfg = readFileSync(join(ROOT, 'cloudflare/previews/wrangler.jsonc'), 'utf8'); } catch {}
  if (cfg !== previewsConfig(slugs)) fail('cloudflare/previews/wrangler.jsonc is out of date with preview/ folders: run npm run build:previews and commit it');
  try { statSync(join(ROOT, 'cloudflare/previews/worker.js')); } catch { fail('cloudflare/previews/worker.js missing'); }
  try {
    const map = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
    if (map.includes('/preview') || slugs.some((s) => map.includes(s + '.rubenjimenez.dev'))) fail('sitemap.xml lists a preview: previews must stay out of search');
  } catch {}
  if (/^\s*'preview',/m.test(readFileSync(join(ROOT, 'scripts/build-site.mjs'), 'utf8'))) fail("scripts/build-site.mjs PUBLIC includes 'preview': previews are served by the cwr-previews Worker, not the portfolio");
}

if (failures.length) {
  console.error(`\n✗ preflight: ${failures.length} problem(s)\n`);
  for (const f of failures) console.error('  ✗ ' + f.replace(/\n/g, '\n    '));
  console.error('\nPush blocked. Fix the above, or push with --no-verify if you must.\n');
  process.exit(1);
}
console.log(`✓ preflight: JS syntax, build ok (${shells.length} route pages + ${projectPages.length} project pages), tests, no secrets, no browser popups, ${pricesNote}, guide PDFs current, hosting config`);
