/**
 * Home page "Live demos" box (the rotating screenshots in the Demo reel section).
 *
 * Admin → Portfolio → Live demos saves the picks on each project
 * (portfolioProjects/<id>/demoReel = 1, 2, 3 … the order). `npm run sync-projects`
 * reads them with the same one public read it already makes and writes
 * scripts/data/demo-reel.json. The build stamps that list into index.html.
 *
 * Costs nothing per visitor: the page has plain <img> tags pointing at files in
 * /assets (served by Cloudflare), and no database read happens on the home page.
 * Only projects with a still image in /assets can be picked.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DEMO_REEL_FILE = join(ROOT, 'scripts', 'data', 'demo-reel.json');
export const MAX_SLIDES = 12;
/** Seconds each screenshot stays up, and the cross-fade. */
const SLIDE_S = 4;
const FADE_S = 0.8;

/** First still image in /assets (same rule as the admin picker and project pages). */
export function localStill(r) {
  const list = [r && r.coverImageUrl, r && r.imageUrl].concat(Array.isArray(r && r.imageUrls) ? r.imageUrls : []);
  for (const u of list) {
    const s = String(u || '').trim();
    if (/^\/?assets\/[^?#\s"'<>]+\.(png|jpe?g|webp)$/i.test(s)) return '/' + s.replace(/^\//, '');
  }
  return '';
}

/** Picked projects in order: [{ id, title, image }]. */
export function reelFromProjects(all) {
  return (all || [])
    .filter((r) => r && Number(r.demoReel) > 0 && localStill(r))
    .sort((a, b) => Number(a.demoReel) - Number(b.demoReel) || String(a.title || '').localeCompare(String(b.title || '')))
    .slice(0, MAX_SLIDES)
    .map((r) => ({ id: String(r.id), title: String(r.title || 'Project').trim().slice(0, 140), image: localStill(r) }));
}

export function readReel() {
  try { return JSON.parse(readFileSync(DEMO_REEL_FILE, 'utf8')).slides || []; } catch { return []; }
}

export function writeReel(slides) {
  mkdirSync(dirname(DEMO_REEL_FILE), { recursive: true });
  writeFileSync(DEMO_REEL_FILE, JSON.stringify({ note: 'Written by npm run sync-projects from Admin → Portfolio → Live demos. Do not edit.', slides }, null, 2) + '\n');
}

/** Shown when nothing is picked in admin (the original hand-made list). */
export const BUILT_IN = [
  '/assets/images/projects/realtor-template/video-home-poster.webp',
  '/assets/images/projects/homeverse/homeverse-1.webp',
  '/assets/images/projects/tradeservice/tradeservice-demo-poster.webp',
  '/assets/images/projects/homecontractors/homecontractors-demo-poster.webp',
  '/assets/images/projects/lawncare/lawncare-demo-poster.webp',
  '/assets/images/projects/rosasalon/rosasalon-1.webp',
  '/assets/images/projects/barbershop/barbershop-1.webp',
  '/assets/images/projects/inktattoo/inktattoo-demo-poster.webp'
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pct = (n) => +n.toFixed(3) + '%';

/** Timing for N slides. One slide: no animation. */
export function reelCss(n) {
  if (n <= 1) return '.cwr-landing-demo-reel[data-reel-n] img{animation:none;opacity:1}';
  const total = n * SLIDE_S;
  const slot = 100 / n;
  const fade = (FADE_S / total) * 100;
  const name = 'cwrDemoReelFade' + n;
  let css = '@keyframes ' + name + '{0%{opacity:0}' + pct(fade) + '{opacity:1}' + pct(slot) + '{opacity:1}' + pct(Math.min(slot + fade, 100)) + '{opacity:0}100%{opacity:0}}' +
    '.cwr-landing-demo-reel[data-reel-n] img{animation:' + name + ' ' + total + 's linear infinite}';
  for (let i = 0; i < n; i++) css += '.cwr-landing-demo-reel[data-reel-n] img:nth-child(' + (i + 1) + '){animation-delay:' + i * SLIDE_S + 's}';
  return css;
}

const REGION = /<!-- demo-reel -->[\s\S]*?<!-- \/demo-reel -->|<div class="cwr-landing-demo-reel"[^>]*>[\s\S]*?<\/div>/;

/**
 * Stamps the reel into index.html: the picks, or BUILT_IN when nothing is picked,
 * plus the fade timing for that many images.
 */
export function stampDemoReel(html, slides) {
  const m = html.match(REGION);
  if (!m) throw new Error('demo reel not found in index.html');
  const list = slides && slides.length ? slides : BUILT_IN.map((image) => ({ image }));
  const imgs = list.map((s) => '<img src="' + esc(s.image) + '" alt="" loading="lazy"' + (s.id ? ' data-project-id="' + esc(s.id) + '"' : '') + '>');
  const block = '<!-- demo-reel -->' +
    '<style>' + reelCss(imgs.length) + '</style>\n' +
    '              <div class="cwr-landing-demo-reel" aria-hidden="true" data-reel-n="' + imgs.length + '">\n' +
    imgs.map((t) => '                ' + t).join('\n') + '\n' +
    '              </div><!-- /demo-reel -->';
  return html.replace(REGION, () => block);
}
