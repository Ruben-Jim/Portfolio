#!/usr/bin/env node
/**
 * Generate the route shells (about/index.html, contact/index.html, … and the portfolio project
 * pages) from index.html INTO _site/ ONLY, stamping per-route SEO into the RAW HTML. The copies
 * are not in the repo: index.html is the one file to edit, and every build (npm run build,
 * Cloudflare Workers Builds) makes them fresh. Preflight fails if one gets committed.
 *
 * Why this exists: GitHub Pages serves a static copy of index.html at every
 * route. A plain `cp` meant all 14 copies carried the homepage's
 * <title>, description and — fatally — <link rel="canonical" href="/">, so
 * Google folded /about, /portfolio, /services-pricing, /business-systems,
 * /contact and /hire-me into the homepage and dropped them from the index.
 * assets/js/seo.js fixes those tags client-side, but that only runs after
 * JS executes; crawlers read the raw bytes first.
 *
 * seo.js is the single source of truth. This script evaluates it in a stub
 * context and reads window.CWR_SEO.PAGES, so page titles/descriptions are
 * edited in exactly one place.
 *
 * Runs inside npm run build (build-site.mjs). `npm run sync` is the same build.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { loadPricing, fillTokens } from './lib/prices.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'index.html');
const SEO_JS = join(ROOT, 'assets/js/seo.js');
// Where the route shells + 404.html are written: the build folder, never the repo root.
const OUT = join(ROOT, process.env.SITE_OUT || '_site');
if (OUT === ROOT) throw new Error('SITE_OUT must be a build folder (_site), not the repo root');

/** Routes that get a physical <route>/index.html shell. */
const ROUTES = [
  'about',
  'testimonials',
  'admin',
  'resume',
  'portfolio',
  'blog',
  'services-pricing',
  'service-pricing',
  'business-systems',
  'hire-me',
  'contact',
  'messages',
  'schedule',
  'privacy',
  'terms',
  'cookies',
  'refund',
  'acceptable-use',
  'accessibility'
];

/** Route slug -> the data-page article whose heading becomes that page's <h1>. */
const ARTICLE_FOR_ROUTE = { 'service-pricing': 'services-pricing' };

// --- load seo.js as the single source of truth -----------------------------

function loadSeo() {
  // seo.js ends with applyFromLocation(); apply() returns early when
  // document.head is missing, so a bare stub is enough to harvest PAGES.
  const sandbox = { window: {}, document: {} };
  sandbox.window.document = sandbox.document;
  vm.createContext(sandbox);
  new vm.Script(readFileSync(SEO_JS, 'utf8'), { filename: 'seo.js' }).runInContext(sandbox);
  const seo = sandbox.window.CWR_SEO;
  if (!seo || !seo.PAGES) throw new Error('seo.js did not expose window.CWR_SEO.PAGES');
  return seo;
}

// Titles and descriptions quote package prices as {pkg_*} tokens; the shells
// carry them filled with the prices the files carry (care-pricing.js defaults,
// kept equal to the live prices by scripts/sync-prices.mjs).
async function fillSeoPrices(seo) {
  const { vars } = await loadPricing();
  for (const key of Object.keys(seo.PAGES)) {
    const entry = seo.PAGES[key];
    // Kept for stamping: the tags carry the template so the sync can redo them.
    entry.titleTemplate = /\{pkg_[a-z_]+\}/.test(entry.title || '') ? entry.title : '';
    entry.descriptionTemplate = /\{pkg_[a-z_]+\}/.test(entry.description || '') ? entry.description : '';
    for (const field of ['title', 'description']) {
      if (typeof entry[field] === 'string') entry[field] = fillTokens(entry[field], vars);
    }
  }
  return seo;
}

// --- html helpers ----------------------------------------------------------

const escAttr = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const escText = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Price markers for a stamped tag whose seo.js text quotes a package price. */
const priceMarker = (template, attr) =>
  template ? ` data-price-template="${escAttr(template)}"` + (attr ? ` data-price-attr="${attr}"` : '') : '';

/**
 * Replace a <meta {attr}="{key}" content="..."> value, or report a miss. With a
 * {pkg_*} template it also carries data-price-template, so the price sync and
 * the pre-push check (scripts/lib/prices.mjs) treat it as a generated copy.
 */
function setMeta(html, attr, key, value, misses, template) {
  const re = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")([^>]*>)`, 'i');
  if (!re.test(html)) {
    misses.push(`meta[${attr}="${key}"]`);
    return html;
  }
  return html.replace(re, (m, a, b, rest) =>
    a + escAttr(value) + b + priceMarker(template, 'content') + rest.replace(/\s+data-price-(?:template|attr)="[^"]*"/g, ''));
}

function setTitle(html, value, misses, template) {
  const re = /<title\b[^>]*>[\s\S]*?<\/title>/i;
  if (!re.test(html)) {
    misses.push('<title>');
    return html;
  }
  return html.replace(re, () => `<title${priceMarker(template)}>${escText(value)}</title>`);
}

function setCanonical(html, href, misses) {
  const re = /(<link\s+rel="canonical"\s+href=")[^"]*(")/i;
  if (!re.test(html)) {
    misses.push('link[rel=canonical]');
    return html;
  }
  return html.replace(re, `$1${escAttr(href)}$2`);
}

/**
 * Give the page exactly one <h1>: demote the homepage hero, then promote the
 * target article's first heading. Styling is class-based (.h2, .article-title,
 * .cwr-landing-title) and .hire-hero h1 is aliased in index.html's inline
 * <style>, so the tag swap is visually inert.
 */
function moveH1(html, articleSlug, misses) {
  const before = html;

  // Demote the home hero h1 -> h2 so it does not compete.
  html = html.replace(
    /<h1(\s+class="cwr-landing-title"[\s\S]*?)<\/h1>/i,
    (m, inner) => `<h2${inner}</h2>`
  );
  if (html === before) misses.push('home hero <h1> (not demoted)');

  // Slice out just this route's <article>...</article> (articles are siblings).
  const start = html.search(new RegExp(`<article[^>]*data-page="${articleSlug}"`, 'i'));
  if (start === -1) {
    misses.push(`<article data-page="${articleSlug}">`);
    return html;
  }
  const after = html.slice(start + 1);
  const nextRel = after.search(/<article[\s>]/i);
  const end = nextRel === -1 ? html.length : start + 1 + nextRel;

  const slice = html.slice(start, end);
  // First <h2 ...>...</h2> in the article is its page title. h2 cannot nest,
  // so the non-greedy match is safe even with <br>/<span> inside.
  const promoted = slice.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/i, (m, attrs, inner) => `<h1${attrs}>${inner}</h1>`);
  if (promoted === slice) {
    misses.push(`first <h2> inside data-page="${articleSlug}"`);
    return html;
  }
  return html.slice(0, start) + promoted + html.slice(end);
}

// --- stamp one shell -------------------------------------------------------

function stamp(html, seoEntry, origin, articleSlug) {
  const misses = [];
  const url = origin + seoEntry.path;

  const tTitle = seoEntry.titleTemplate;
  const tDesc = seoEntry.descriptionTemplate;
  html = setTitle(html, seoEntry.title, misses, tTitle);
  html = setMeta(html, 'name', 'title', seoEntry.title, misses, tTitle);
  html = setMeta(html, 'name', 'description', seoEntry.description, misses, tDesc);
  html = setMeta(html, 'name', 'robots', seoEntry.robots, misses);

  html = setMeta(html, 'property', 'og:url', url, misses);
  html = setMeta(html, 'property', 'og:title', seoEntry.title, misses, tTitle);
  html = setMeta(html, 'property', 'og:description', seoEntry.description, misses, tDesc);

  html = setMeta(html, 'property', 'twitter:url', url, misses);
  html = setMeta(html, 'property', 'twitter:title', seoEntry.title, misses, tTitle);
  html = setMeta(html, 'property', 'twitter:description', seoEntry.description, misses, tDesc);

  const image = origin + '/assets/images/og/' + (seoEntry.image || 'home.jpg');
  html = setMeta(html, 'property', 'og:image', image, misses);
  html = setMeta(html, 'property', 'twitter:image', image, misses);

  html = setCanonical(html, url, misses);

  if (articleSlug) html = moveH1(html, articleSlug, misses);

  return { html, misses };
}

// --- main ------------------------------------------------------------------

// --- landing marquee: render it into index.html ---------------------------
// The marquee tiles are the homepage's LCP on phones. Built by script.js they
// can't start loading until that (large) bundle runs, so we render the same
// markup into the raw HTML from LANDING_MARQUEE_PROJECTS in script.js, which
// stays the single source. script.js skips its rebuild when data-marquee-ready="1".
function stampLandingMarquee() {
  const js = readFileSync(join(ROOT, 'assets/js/script.js'), 'utf8');
  const start = js.indexOf('var LANDING_MARQUEE_PROJECTS');
  const end = js.indexOf('window.initLandingProjectMarquee');
  if (start < 0 || end < 0) throw new Error('marquee code not found in script.js');
  const stage = { dataset: {}, innerHTML: '' };
  vm.runInNewContext(js.slice(start, end) + '\ninitLandingProjectMarquee();', {
    document: { querySelector: () => stage }
  });
  const html = readFileSync(SRC, 'utf8');
  const re = /<div class="cwr-landing-visual-stage" data-landing-marquee[^>]*>[\s\S]*?<\/div><!-- \/landing-marquee -->|<div class="cwr-landing-visual-stage" data-landing-marquee><\/div>/;
  if (!re.test(html)) throw new Error('marquee stage not found in index.html');
  const out = html.replace(re, '<div class="cwr-landing-visual-stage" data-landing-marquee data-marquee-ready="1">' + stage.innerHTML + '</div><!-- /landing-marquee -->');
  writeFileSync(SRC, out);
  console.log('  ✓ index.html  →  landing marquee rendered into HTML');
}
stampLandingMarquee();

// --- Live demos (Demo reel): picks from Admin → Portfolio → Live demos --------
// scripts/data/demo-reel.json (npm run sync-projects) → plain <img> tags in index.html.
{
  const { readReel, stampDemoReel } = await import('./lib/demo-reel.mjs');
  const before = readFileSync(SRC, 'utf8');
  const slides = readReel();
  const after = stampDemoReel(before, slides);
  if (after !== before) writeFileSync(SRC, after);
  console.log(`  ✓ index.html  →  Live demos: ${slides.length ? slides.length + ' picked' : 'built-in images'}`);
}

const seo = await fillSeoPrices(loadSeo());
const source = readFileSync(SRC, 'utf8');
let failed = false;

function report(label, misses) {
  if (misses.length) {
    failed = true;
    console.error(`  ✗ ${label} — could not stamp: ${misses.join(', ')}`);
  } else {
    console.log(`  ✓ ${label}`);
  }
}

console.log('Syncing SPA shells from index.html\n');

// 404.html: branded not-found page (wrangler.jsonc not_found_handling: "404-page").
{
  const templatePath = join(ROOT, 'assets/templates/site-404.html');
  try {
    const branded = readFileSync(templatePath, 'utf8');
    writeFileSync(join(OUT, '404.html'), branded);
    console.log('  ✓ 404.html  →  branded not-found (from assets/templates/site-404.html)');
  } catch (err) {
    failed = true;
    console.error('  ✗ 404.html — missing assets/templates/site-404.html');
  }
}

for (const route of ROUTES) {
  const entry = seo.resolve(route);
  const articleSlug = ARTICLE_FOR_ROUTE[route] || route;
  const { html, misses } = stamp(source, entry, seo.ORIGIN, articleSlug);
  mkdirSync(join(OUT, route), { recursive: true });
  writeFileSync(join(OUT, route, 'index.html'), html);
  report(`${route}/index.html  →  ${entry.title}`, misses);
}

// Project pages (/portfolio/<slug>/) follow the Portfolio shell, from the last
// `npm run sync-projects` snapshot (no network here).
{
  const { readSnapshot, writeProjectPages } = await import('./lib/project-pages.mjs');
  const snap = readSnapshot();
  if (!snap || !Array.isArray(snap.pages) || !snap.pages.length) {
    console.log('  · project pages: no snapshot yet (run npm run sync-projects)');
  } else {
    const r = writeProjectPages(snap.pages, OUT);
    if (r.failed.length) { failed = true; console.error(`  ✗ project pages — could not stamp: ${r.failed.join('; ')}`); }
    else console.log(`  ✓ portfolio/<project>/index.html  →  ${r.written.length} project pages${r.removed.length ? `, removed ${r.removed.join(', ')}` : ''}`);
  }
}

console.log(`\n${failed ? 'Synced WITH WARNINGS — see ✗ above.' : 'All shells synced and stamped.'}`);
process.exit(failed ? 1 : 0);
