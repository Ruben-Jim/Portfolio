#!/usr/bin/env node
/**
 * Editable package prices (care-pricing.js): saved prices override the code
 * defaults, ranges stay ranges, bad values fall back, offers must stay under
 * the new price, and every token / helper reads the live price.
 *
 *   node scripts/test-prices.mjs
 */
import fs from 'node:fs';
import vm from 'node:vm';

let failed = 0;
const ok = (cond, msg, extra) => {
  console.log(`${cond ? '✓' : '✗'} ${msg}${cond || extra === undefined ? '' : '  → ' + JSON.stringify(extra)}`);
  if (!cond) failed++;
};
const SRC = fs.readFileSync('assets/js/care-pricing.js', 'utf8');

/** A fresh care-pricing.js. `stored` is what /agencyPricing holds. */
async function load(stored, opts = {}) {
  const writes = [];
  const sandbox = { console, setTimeout, Promise, Date, Math, JSON, Number, String, Object, Array, isFinite };
  sandbox.window = sandbox;
  if (!opts.noSdk) {
    sandbox.rtdb = {};
    sandbox.rtdbRef = (_d, p) => p;
    sandbox.rtdbGet = async () => ({ val: () => stored });
    sandbox.rtdbUpdate = async (p, patch) => { writes.push({ p, patch }); };
  }
  if (opts.fetch) sandbox.fetch = opts.fetch;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(SRC, ctx);
  await sandbox.PackagePricing.load();
  return { PP: sandbox.PackagePricing, CP: sandbox.CarePricing, win: sandbox, writes };
}

// ——— defaults ———
{
  const { PP } = await load(null);
  ok(PP.packageById('starter').price === 1500, 'no saved prices: code default ($1,500)');
  ok(PP.regularLabel(PP.packageById('agency')) === '$6,000–$12,000', 'ranges keep from–to');
  ok(PP.filesBehind().length === 0, 'nothing behind when live = defaults');
}

// ——— Link Tree: monthly, three tiers, yearly prices ———
{
  const { PP, CP } = await load(null);
  const v = CP.i18nVars();
  ok(PP.regularLabel(PP.packageById('linktree')) === '$17–$35/mo', 'monthly label: Foundation–Premium per month');
  ok(v.pkg_linktree === '$17/mo' && v.pkg_linktree_n === '$17' && v.pkg_linktree_mid === '$25/mo' && v.pkg_linktree_max === '$35/mo', 'monthly tier tokens', v);
  ok(v.pkg_linktree_range === '$17–$35/mo' && v.pkg_linktree_range_n === '$17–$35', 'range tokens, with and without /mo');
  ok(v.pkg_linktree_year === '$168' && v.pkg_linktree_mid_year === '$264' && v.pkg_linktree_max_year === '$384', 'yearly tokens');
  ok(v.pkg_linktree_year_mo === '$14' && v.pkg_linktree_mid_year_mo === '$22' && v.pkg_linktree_max_year_mo === '$32', 'yearly per-month tokens');
  ok(v.pkg_from === '$499', 'Link Tree never counts toward "from"');
  ok(PP.priceHtml('linktree', 'es').includes('/mes') && PP.priceHtml('linktree', 'en').includes('/mo'), 'card price says /mo or /mes');
  ok(PP.packagePrice('linktree') === 17 && !PP.activeOffer('linktree'), 'packagePrice = Foundation monthly; no offers');
}
{
  const { PP } = await load({ packagePrices: { linktree: { price: 99, max: 199 } } });
  ok(PP.regularLabel(PP.packageById('linktree')) === '$17–$35/mo', 'an old one-time { price, max } row is ignored');
}
{
  const { PP } = await load({ packagePrices: { linktree: { monthly: 19, mid: 27, max: 39, yearly: 192, midYearly: 288, maxYearly: 432 } } });
  const lt = PP.packageById('linktree');
  ok(lt.price === 19 && lt.mid === 27 && lt.max === 39 && lt.maxYearly === 432, 'saved monthly tiers apply', lt);
  ok(PP.filesBehind().some((b) => b.id === 'linktree' && b.files === '$17–$35/mo' && b.live === '$19–$39/mo'), 'filesBehind sees monthly changes');
  const row = PP.normalizePrices({ linktree: { monthly: '19', mid: 27, max: 39, yearly: 192, midYearly: 288, maxYearly: 432 } }).linktree;
  ok(row.price === 19 && row.monthly === 19, 'saved row carries price (for the leads function) and monthly', row);
  const base = PP.normalizePrices(null);
  ok(PP.validatePricing(Object.assign({}, base, { linktree: { monthly: 30, mid: 25, max: 35, yearly: 168, midYearly: 264, maxYearly: 384 } }), {})
    .some((e) => /Link Tree/.test(e) && /go up/.test(e)), 'monthly tiers must go up');
  ok(PP.validatePricing(Object.assign({}, base, { linktree: { monthly: 17, mid: 25, max: 35, yearly: 0, midYearly: 264, maxYearly: 384 } }), {})
    .some((e) => /Foundation yearly/.test(e)), 'every tier price must be at least $1');
}

// ——— saved prices win, by reference everywhere ———
{
  const { PP, CP, win } = await load({ packagePrices: { starter: { price: 1800 }, agency: { price: 7000, max: 14000 } } });
  const fromList = PP.PACKAGES.find((p) => p.id === 'starter');
  ok(PP.packageById('starter').price === 1800 && fromList.price === 1800, 'saved price wins (packageById and PACKAGES)');
  ok(PP.packagePrice('starter') === 1800, 'packagePrice uses it');
  ok(PP.regularLabel(PP.packageById('agency')) === '$7,000–$14,000', 'saved range');
  ok(PP.packagePhrase('starter') === 'our Website + App (retired) package is $1,800', 'outreach phrase follows');
  ok(PP.packageOptionLabel('starter') === 'Website + App (retired) — $1,800', 'dropdown label follows');
  ok(PP.priceHtml('starter', 'en') === '$1,800', 'Services card price follows');
  const v = CP.i18nVars();
  ok(v.pkg_starter === '$1,800' && v.pkg_agency === '$7,000' && v.pkg_agency_max === '$14,000' && v.pkg_agency_range === '$7,000–$14,000', 'i18n tokens', v);
  ok(v.pkg_starter_page === '$499' && v.pkg_from === '$499', 'unsaved packages keep defaults; pkg_from = cheapest website package');
  ok(v.pkg_agency_k === '$7k' && v.pkg_agency_max_k === '$14k' && v.pkg_studio_k === '$15k', '"k" shorthand tokens for the big packages', v);
  ok(v.pkg_starter_k === '$1.8k', 'shorthand keeps one decimal when needed', v.pkg_starter_k);
  ok(win.CWR_I18N_VARS.pkg_starter === '$1,800', 'tokens published to CWR_I18N_VARS');
  ok(PP.fill('Choose {pkg_starter} Package · from {pkg_from} · {pkg_nope}') === 'Choose $1,800 Package · from $499 · {pkg_nope}', 'fill() replaces known tokens only');
  const behind = PP.filesBehind();
  ok(behind.length === 2 && behind.some((b) => b.id === 'starter' && b.files === '$1,500' && b.live === '$1,800'), 'filesBehind lists changed packages', behind);
  ok(PP.DEFAULT_PRICES.starter.price === 1500, 'defaults snapshot is untouched');
}

// ——— pkg_from tracks the cheapest website package ———
{
  const { CP } = await load({ packagePrices: { 'starter-page': { price: 599 } } });
  ok(CP.i18nVars().pkg_from === '$599', 'raising Starter raises "from"');
}

// ——— bad stored values fall back ———
{
  const { PP } = await load({ packagePrices: { starter: { price: 'abc' }, growth: { price: -5 }, agency: { price: 13000, max: 12000 }, website: { price: 1250.6 }, bogus: { price: 1 } } });
  ok(PP.packageById('starter').price === 1500 && PP.packageById('growth').price === 1500, 'non-numbers and negatives use the default');
  ok(PP.packageById('website').price === 1251, 'fractions round to whole dollars');
  const ag = PP.packageById('agency');
  ok(ag.price === 13000 && !ag.max, 'a "to" at or below "from" is dropped instead of showing a backwards range', ag);
  ok(!PP.packageById('bogus'), 'unknown ids are ignored');
}

// ——— validation ———
{
  const { PP } = await load({ packageOffers: { website: { enabled: true, price: 899 } } });
  const base = PP.normalizePrices(null);
  ok(PP.validatePricing(base, PP.offers).length === 0, 'current prices + offers are valid');
  ok(PP.validatePricing(Object.assign({}, base, { website: { price: 899 } }), PP.offers).some((e) => /Business Package/.test(e) && /offer/i.test(e)),
    'a new price that is not above the live offer is refused, naming the package');
  ok(PP.validatePricing(Object.assign({}, base, { starter: { price: 0 } }), {}).some((e) => /Website \+ App \(retired\)/.test(e)), 'price must be at least $1');
  ok(PP.validatePricing(Object.assign({}, base, { starter: { price: 12.5 } }), {}).some((e) => /whole/.test(e)), 'price must be whole dollars');
  ok(PP.validatePricing(Object.assign({}, base, { agency: { price: 7000, max: 7000 } }), {}).some((e) => /Business Platform/.test(e)), 'a range needs "to" above "from"');
  ok(PP.validatePricing(base, { growth: { enabled: true, price: 4000 } }).some((e) => /Premium Package/.test(e)), 'an offer above the regular price is refused');
  ok(PP.validatePricing(base, { growth: { enabled: false, price: 4000 } }).length === 0, 'a switched-off offer is not checked');
}

// ——— save writes prices and offers together ———
{
  const { PP, writes } = await load(null);
  const prices = PP.normalizePrices({ starter: { price: '1,800' } });
  await PP.savePricing(prices, PP.offers);
  const w = writes[0];
  ok(writes.length === 1 && w.p === 'agencyPricing' && w.patch.packagePrices && w.patch.packageOffers && w.patch.updatedAt, 'one update with prices + offers', w);
  ok(w.patch.packagePrices.starter.price === 1800, '"1,800" saves as 1800');
  ok(PP.packageById('starter').price === 1800, 'live price applied after save');
}

// ——— no Firebase SDK on the page: public REST read ———
{
  let asked = '';
  const fetch = async (url) => { asked = url; return { ok: true, json: async () => ({ packagePrices: { growth: { price: 3900 } } }) }; };
  const { PP } = await load(null, { noSdk: true, fetch });
  ok(/agencyPricing\.json$/.test(asked), 'reads /agencyPricing.json over REST', asked);
  ok(PP.packageById('growth').price === 3900, 'REST prices apply');
}

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
