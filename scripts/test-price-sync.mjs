#!/usr/bin/env node
/**
 * scripts/lib/prices.mjs: every typed package price in the files is a marked
 * copy the sync can rewrite, and nothing else is touched.
 *
 *   node scripts/test-price-sync.mjs
 */
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ROOT, loadPricing, loadI18nEn, renderHtml, renderLlms, renderClientDefaults, renderFunctionDefaults,
  staleFiles, unmarkedPrices, readAllowlist
} from './lib/prices.mjs';

let failed = 0;
const ok = (cond, msg, extra) => {
  console.log(`${cond ? '✓' : '✗'} ${msg}${cond || extra === undefined ? '' : '  → ' + JSON.stringify(extra).slice(0, 600)}`);
  if (!cond) failed++;
};

const files = await loadPricing();
const live = await loadPricing({ packagePrices: { linktree: { price: 149, max: 249 } } });
const en = { 'services.lt_cta': 'Get a Link Tree for {pkg_linktree}', 'home.price_line': 'Monthly plans from <strong>{pkg_from}</strong> · yearly {ess_permo}/mo', 'plain.key': 'No price here' };

// ——— HTML markers ———
{
  const html = [
    '<label for="x" data-price-template="Link Tree ({pkg_linktree}) demo">Link Tree ($99) demo</label>',
    '<meta name="description" content="Link Tree from $99." data-price-template="Link Tree from {pkg_linktree}." data-price-attr="content">',
    '<div class="enterprise-price" data-package-price="linktree">$99–$199</div>',
    '<span data-i18n="services.lt_cta">Get a Link Tree for $99</span>',
    '<p class="cwr-landing-price" data-i18n="home.price_line">Monthly plans from <strong>$79/mo</strong> · yearly $44/mo</p>',
    '<p data-i18n="plain.key">Untouched $99 figure</p>',
    '<span class="matcher-option-text">Under ~$1,500</span>'
  ].join('\n');
  const out = renderHtml(html, live, en).split('\n');
  ok(out[0].includes('>Link Tree ($149) demo</label>'), 'text template filled', out[0]);
  ok(out[1].includes('content="Link Tree from $149."'), 'meta attribute template filled', out[1]);
  ok(out[2].includes('>$149–$249</div>'), 'data-package-price gets the regular label', out[2]);
  ok(out[3].includes('>Get a Link Tree for $149</span>'), 'i18n element with a {pkg_} string is rendered', out[3]);
  ok(out[4].includes('Monthly plans from <strong>$79/mo</strong> · yearly $51/mo'), 'i18n rendering keeps markup and fills plan tokens too (Website Plan yearly at the 35% default)', out[4]);
  ok(out[5].includes('Untouched $99 figure'), 'i18n strings without {pkg_} tokens are left alone');
  ok(out[6].includes('Under ~$1,500'), 'unmarked figures are never rewritten');
  ok(renderHtml(renderHtml(html, live, en), live, en) === renderHtml(html, live, en), 'rendering twice changes nothing');
  const filePrice = files.PP.packageById('linktree').price;
  ok(renderHtml(html, files, en).split('\n')[3].includes('Get a Link Tree for $' + filePrice), 'with the file prices it renders what the files say');
}

// ——— llms.txt ———
{
  const txt = '- **Link Tree — $99–$199** (~3–5 days)\n- **Monthly Website Plan — $79/mo or $617/yr**\n- Budget under ~$1,500? Ask.';
  const out = renderLlms(txt, live);
  ok(out.includes('**Link Tree — $149–$249**'), 'llms.txt package bullets by name', out);
  ok(out.includes('**Monthly Website Plan — $79/mo or $617/yr**') && out.includes('under ~$1,500?'), 'llms.txt leaves plan bullets and other figures');
}

// ——— defaults tables ———
{
  const cp = readFileSync(join(ROOT, 'assets/js/care-pricing.js'), 'utf8');
  const out = renderClientDefaults(cp, live);
  ok(/\{ id: 'linktree', [^\n]*price: 149, max: 249/.test(out), 'care-pricing.js defaults rewritten');
  ok(renderClientDefaults(cp, files) === cp, 'care-pricing.js defaults match the file prices today');
  const fn = readFileSync(join(ROOT, 'functions/inbound-leads.js'), 'utf8');
  const fnOut = renderFunctionDefaults(fn, live);
  ok(/\n  linktree: \{ name: "Link Tree", price: 149,/.test(fnOut), 'Cloud Function defaults rewritten');
  ok(/\n  essential: \{ name: "Monthly Website Plan", price: 79,/.test(fnOut), 'Cloud Function plan rows are left alone');
  ok(renderFunctionDefaults(fn, files) === fn, 'Cloud Function defaults match the file prices today');
}

// ——— guard, on a scratch tree ———
{
  const root = mkdtempSync(join(tmpdir(), 'price-guard-'));
  mkdirSync(join(root, 'assets/js'), { recursive: true });
  mkdirSync(join(root, 'examples'), { recursive: true });
  writeFileSync(join(root, 'index.html'), '<script src="/assets/js/script.js?v=1"></script>\n<p data-price-template="Link Tree {pkg_linktree}">Link Tree $99</p>\n<p>Hand-typed Link Tree $99 here</p>\n<p>Under ~$1,500</p>\n');
  writeFileSync(join(root, 'llms.txt'), '- **Link Tree — $99–$199** (3–5 days)\n');
  writeFileSync(join(root, 'assets/js/x.js'), "var a = 'Agencies charge $15k–$40k'; var b = 'Link Tree is $199 flat';\n");
  const hits = unmarkedPrices(files, en, [{ text: 'Under ~$1,500' }, { text: '$15k–$40k', file: 'assets/js/x.js' }], root);
  const where = hits.map((h) => h.file + ':' + h.line + ' ' + h.figure);
  ok(where.includes('index.html:3 $99') && where.includes('assets/js/x.js:1 $199'), 'hand-typed prices are caught', where);
  ok(!where.some((w) => /index\.html:2|llms\.txt|\$1,500|\$15k/.test(w)), 'marked copies, llms bullets and allowlisted text pass', where);
}

// ——— the repo itself ———
{
  const realEn = loadI18nEn();
  const stale = staleFiles(files, realEn);
  ok(stale.length === 0, 'every typed copy in the repo matches the file prices', stale.slice(0, 5));
  const hits = unmarkedPrices(files, realEn, readAllowlist());
  ok(hits.length === 0, 'no package price is typed outside a marker', hits.slice(0, 8));
}

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
