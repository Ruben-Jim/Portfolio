#!/usr/bin/env node
/**
 * Editable prices (care-pricing.js): the Link Tree price can be saved over the code
 * default; the monthly plans are fixed. Saved prices override the code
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
  ok(PP.PACKAGES.length === 1 && PP.PACKAGES[0].id === 'linktree', 'only Link Tree is a one-time package');
  ok(PP.regularLabel(PP.packageById('linktree')) === '$99–$199', 'ranges keep from–to');
  ok(PP.filesBehind().length === 0, 'nothing behind when live = defaults');
}

// ——— monthly plans: fixed prices, never offers ———
{
  const { PP, CP } = await load({ packagePrices: { essential: { price: 49 } }, packageOffers: { essential: { enabled: true, price: 59 } } });
  ok(PP.products().map((p) => p.id).join() === 'essential,standard,priority,linktree', 'products(): the 3 plans, then Link Tree');
  ok(PP.packageById('essential').price === 79 && PP.packageById('essential').monthly, 'plans keep their fixed monthly price');
  ok(PP.regularLabel(PP.packageById('standard')) === '$150/mo', 'plan label is per month');
  ok(PP.activeOffer('essential') === null, 'plans never have an offer');
  ok(PP.packagePhrase('essential') === 'our Monthly Website Plan is $79/mo with $0 down', 'outreach phrase for a plan', PP.packagePhrase('essential'));
  ok(PP.packageOptionLabel('priority') === 'Priority Plan — $300/mo', 'dropdown label for a plan');
  ok(/\/mes/.test(PP.priceHtml('essential', 'es')) && /\/mo/.test(PP.priceHtml('essential', 'en')), 'card price has the period in both languages');
  const v = CP.i18nVars();
  ok(v.pkg_from === '$79/mo' && v.pkg_plan_standard === '$150/mo' && v.pkg_plan_priority === '$300/mo', 'plan tokens', v);
  ok(!('pkg_starter' in v) && !('pkg_growth' in v), 'retired package tokens are gone');
}

// ——— saved prices win, by reference everywhere ———
{
  const { PP, CP, win } = await load({ packagePrices: { linktree: { price: 149, max: 249 } } });
  const fromList = PP.PACKAGES.find((p) => p.id === 'linktree');
  ok(PP.packageById('linktree').price === 149 && fromList.price === 149, 'saved price wins (packageById and PACKAGES)');
  ok(PP.packagePrice('linktree') === 149, 'packagePrice uses it');
  ok(PP.regularLabel(PP.packageById('linktree')) === '$149–$249', 'saved range');
  ok(PP.packagePhrase('linktree') === 'our Link Tree package runs $149–$249', 'outreach phrase follows', PP.packagePhrase('linktree'));
  ok(PP.packageOptionLabel('linktree') === 'Link Tree — $149–$249', 'dropdown label follows', PP.packageOptionLabel('linktree'));
  const v = CP.i18nVars();
  ok(v.pkg_linktree === '$149' && v.pkg_linktree_max === '$249' && v.pkg_linktree_range === '$149–$249', 'i18n tokens', v);
  ok(win.CWR_I18N_VARS.pkg_linktree === '$149', 'tokens published to CWR_I18N_VARS');
  ok(PP.fill('Link Tree {pkg_linktree} · plans from {pkg_from} · {pkg_nope}') === 'Link Tree $149 · plans from $79/mo · {pkg_nope}', 'fill() replaces known tokens only');
  const behind = PP.filesBehind();
  ok(behind.length === 1 && behind[0].id === 'linktree' && behind[0].files === '$99–$199' && behind[0].live === '$149–$249', 'filesBehind lists changed packages', behind);
  ok(PP.DEFAULT_PRICES.linktree.price === 99, 'defaults snapshot is untouched');
}

// ——— bad stored values fall back ———
{
  const a = await load({ packagePrices: { linktree: { price: 'abc' }, bogus: { price: 1 } } });
  ok(a.PP.packageById('linktree').price === 99, 'non-numbers use the default');
  ok(!a.PP.packageById('bogus'), 'unknown ids are ignored');
  const b = await load({ packagePrices: { linktree: { price: 120.6 } } });
  ok(b.PP.packageById('linktree').price === 121, 'fractions round to whole dollars');
  const c = await load({ packagePrices: { linktree: { price: 300, max: 200 } } });
  const lt = c.PP.packageById('linktree');
  ok(lt.price === 300 && !lt.max, 'a "to" at or below "from" is dropped instead of showing a backwards range', lt);
}

// ——— validation ———
{
  const { PP } = await load({ packageOffers: { linktree: { enabled: true, price: 79 } } });
  const base = PP.normalizePrices(null);
  ok(PP.validatePricing(base, PP.offers).length === 0, 'current prices + offers are valid');
  ok(PP.validatePricing(Object.assign({}, base, { linktree: { price: 79 } }), PP.offers).some((e) => /Link Tree/.test(e) && /offer/i.test(e)),
    'a new price that is not above the live offer is refused, naming the package');
  ok(PP.validatePricing(Object.assign({}, base, { linktree: { price: 0 } }), {}).some((e) => /Link Tree/.test(e)), 'price must be at least $1');
  ok(PP.validatePricing(Object.assign({}, base, { linktree: { price: 12.5 } }), {}).some((e) => /whole/.test(e)), 'price must be whole dollars');
  ok(PP.validatePricing(Object.assign({}, base, { linktree: { price: 150, max: 150 } }), {}).some((e) => /Link Tree/.test(e)), 'a range needs "to" above "from"');
  ok(PP.validatePricing(base, { linktree: { enabled: true, price: 400 } }).some((e) => /Link Tree/.test(e)), 'an offer above the regular price is refused');
  ok(PP.validatePricing(base, { linktree: { enabled: false, price: 400 } }).length === 0, 'a switched-off offer is not checked');
}

// ——— save writes prices and offers together ———
{
  const { PP, writes } = await load(null);
  const prices = PP.normalizePrices({ linktree: { price: '1,200' } });
  await PP.savePricing(prices, PP.offers);
  const w = writes[0];
  ok(writes.length === 1 && w.p === 'agencyPricing' && w.patch.packagePrices && w.patch.packageOffers && w.patch.updatedAt, 'one update with prices + offers', w);
  ok(w.patch.packagePrices.linktree.price === 1200, '"1,200" saves as 1200');
  ok(PP.packageById('linktree').price === 1200, 'live price applied after save');
}

// ——— no Firebase SDK on the page: public REST read ———
{
  let asked = '';
  const fetch = async (url) => { asked = url; return { ok: true, json: async () => ({ packagePrices: { linktree: { price: 129 } } }) }; };
  const { PP } = await load(null, { noSdk: true, fetch });
  ok(/agencyPricing\.json$/.test(asked), 'reads /agencyPricing.json over REST', asked);
  ok(PP.packageById('linktree').price === 129, 'REST prices apply');
}

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
