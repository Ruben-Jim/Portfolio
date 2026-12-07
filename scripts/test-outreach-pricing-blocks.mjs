#!/usr/bin/env node
/**
 * Outreach composer — plan/package line + Link Tree line. Run from the repo root:
 *   node scripts/test-outreach-pricing-blocks.mjs
 *
 * Guards: legacy saved scripts get the block tokens, the package line follows
 * the Package picker (summary by default, offer-first when asked), the Link
 * Tree line follows its checkbox, hand edits survive control changes, and a
 * saved edit never loses the block tokens.
 */
import fs from 'node:fs';
import vm from 'node:vm';

function mkEl(id, tag = 'div') {
  return {
    id, tagName: tag, value: '', textContent: '', innerHTML: '',
    hidden: false, disabled: false, checked: false, className: '', children: [],
    _listeners: {},
    addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); },
    setAttribute() {}, appendChild(c) { this.children.push(c); },
    click() { (this._listeners.click || []).forEach(f => f()); },
    input() { (this._listeners.input || []).forEach(f => f()); },
    change() { (this._listeners.change || []).forEach(f => f()); },
    focus() {},
    classList: { toggle() {}, add() {}, remove() {} },
    closest() { return null; },
    querySelector() { return null; }
  };
}

const ids = ['outreach-composer', 'outreach-script-select', 'outreach-steps', 'outreach-preview', 'outreach-warn',
  'outreach-count', 'outreach-script-meta', 'outreach-status', 'outreach-var-name', 'outreach-var-company',
  'outreach-var-city', 'outreach-var-demo', 'outreach-var-phone', 'outreach-var-email', 'outreach-var-package',
  'outreach-copy', 'outreach-text', 'outreach-email', 'outreach-call', 'outreach-script-menu', 'outreach-ads',
  'outreach-ads-wrap', 'outreach-ask', 'outreach-ask-text', 'outreach-ask-actions', 'outreach-lead-status',
  'outreach-pricing-blocks', 'outreach-offer-wrap', 'outreach-offer-lead', 'outreach-offer-hint',
  'outreach-offer-lead-row', 'outreach-offer-lead-select', 'outreach-offer-lead-custom-wrap',
  'outreach-offer-lead-custom', 'outreach-linktree-wrap', 'outreach-linktree', 'outreach-offer-oneoff',
  'outreach-offer-oneoff-note', 'outreach-offer-price', 'outreach-offer-spots', 'outreach-offer-ends', 'outreach-var-demo-select'];
const store = Object.fromEntries(ids.map(i => [i, mkEl(i, i === 'outreach-preview' ? 'textarea' : 'div')]));
store['outreach-var-package'].value = 'essential';

const seedSrc = fs.readFileSync('assets/js/outreach-scripts-seed.js', 'utf8');

// A saved no-site-ig from before the change: package + Link Tree as plain text.
const LEGACY_TEXT =
  'Hey! I’m Ruben with @codewithruben. Noticed [Company] doesn’t have a website up yet. Let me know if you’d want to see a mockup!' +
  '\n\nFor reference, [package], with your first month of care included.' +
  '\n\nNot ready for a full site? I also build a custom link page for your Instagram bio (a branded Linktree), live in a few days from $99: rubenjimenez.dev/link-in-bio';

let scripts = null;
// Live offer on the Link Tree; monthly plans never have one.
const pricing = { packageOffers: { linktree: { enabled: true, price: 79, spots: 5, claimed: 2 } } };

const sandbox = {
  console,
  localStorage: { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; } },
  document: {
    head: { appendChild(s) { vm.runInContext(seedSrc, ctx); s.onload(); } },
    getElementById: id => store[id] || null,
    createElement: t => mkEl('', t),
    querySelectorAll: () => []
  },
  setTimeout,
  setBusinessDocSelectOptions(hidden, options, opts) {
    if (hidden && opts && opts.value != null) hidden.value = String(opts.value);
  },
  setBusinessDocSelectValue(hidden, value) { if (hidden) hidden.value = value == null ? '' : String(value); },
  initBusinessDocCustomSelects() {},
  syncBusinessDocSelectUI() {}
};
sandbox.window = sandbox;
sandbox.navigator = { clipboard: { writeText: async () => {} } };
sandbox.rtdb = {};
sandbox.rtdbRef = (_d, p) => p;
sandbox.rtdbGet = async p => ({ val: () => (String(p).startsWith('agencyPricing') ? pricing : scripts) });
sandbox.rtdbSet = async (_p, v) => { scripts = v; };
sandbox.rtdbUpdate = async (p, patch) => {
  if (String(p).startsWith('agencyOutreachScripts/')) {
    const id = p.split('/')[1];
    scripts[id] = Object.assign({}, scripts[id], patch);
  } else if (p === 'agencyOutreachScripts') {
    scripts = Object.assign({}, scripts, patch);
  }
};

const ctx = vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('assets/js/care-pricing.js', 'utf8'), ctx);
await sandbox.PackagePricing.load();

// Seed RTDB from the seed file, then swap in the legacy copy of no-site-ig.
vm.runInContext(seedSrc, ctx);
scripts = {};
for (const s of sandbox.OUTREACH_SCRIPT_SEEDS) {
  scripts[s.id] = { label: s.label, tag: s.tag, vertical: s.vertical, demoLink: s.demoLink, order: s.order,
    text: s.text, subject: s.subject, email: s.email, call: s.call };
}
scripts['no-site-ig'].text = LEGACY_TEXT;

vm.runInContext(fs.readFileSync('assets/js/outreach-composer.js', 'utf8'), ctx);

const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) process.exitCode = 1; };
const body = () => store['outreach-preview'].value;
const pick = id => { store['outreach-script-select'].value = id; store['outreach-script-select'].change(); };

await sandbox.window.CWR_OUTREACH.open();
store['outreach-var-company'].value = 'Shack In The Back Grooming';
store['outreach-var-company'].input();

const PLAN_LINE = 'Monthly Website Plan — $79/mo, $0 down: one branded page plus an owner admin for quotes, messages, and jobs, in English and Spanish, with hosting and updates. 12-month minimum, billing starts when the site goes live.';

pick('no-site-ig');
ok(!body().includes('For reference,'), 'legacy package sentence replaced by the package line');
ok(body().includes(PLAN_LINE), 'plan line shows the monthly price, $0 down and what is included');
ok(!body().includes('care included'), 'no care-plan wording left');
ok(store['outreach-offer-wrap'].hidden === true, 'no offer controls for a monthly plan');
ok(store['outreach-linktree'].checked === true && store['outreach-linktree-wrap'].hidden === false,
  'Link Tree checkbox shown and checked on a no-website script');
ok(body().includes('Not ready for a full site? Our Link Tree package is $79 (normally $99–$199) for the next 3 clients. Example: rubenjimenez.dev/link-in-bio'),
  'Link Tree line uses the live offer + example link');
ok(!/\[(package line|link tree line)\]/.test(body()), 'no block tokens left in the message');

// Demo picker → Live example line, right after the mockup ask.
ok(!body().includes('Live example'), 'no-website script starts on No demo (no Live example line)');
ok(store['outreach-var-demo-select'].value === '', 'demo picker shows No demo');
store['outreach-var-demo-select'].value = 'https://pawshine.expo.app';
store['outreach-var-demo-select'].change();
ok(/mockup!\n\nLive example: https:\/\/pawshine\.expo\.app\n\nMonthly Website Plan/.test(body()),
  'Live example line sits after the mockup ask, before the package line');
store['outreach-var-demo-select'].value = '__custom';
store['outreach-var-demo-select'].change();
ok(store['outreach-var-demo'].hidden === false, 'Custom URL shows the URL box');
store['outreach-var-demo'].value = 'https://barkavenue.expo.app';
store['outreach-var-demo'].input();
ok(body().includes('Live example: https://barkavenue.expo.app'), 'custom demo URL used');
store['outreach-var-demo-select'].value = '';
store['outreach-var-demo-select'].change();
ok(!body().includes('Live example') && !/\n{3,}/.test(body()), 'No demo removes the line cleanly');

store['outreach-linktree'].checked = false;
store['outreach-linktree'].change();
ok(!body().includes('Link Tree package is'), 'unchecking removes the Link Tree line');
ok(!/\n{3,}/.test(body()) && !/\s$/.test(body()), 'no leftover blank lines when a block is removed');

store['outreach-var-package'].value = 'standard';
store['outreach-var-package'].change();
ok(body().includes('Standard Plan — $150/mo, $0 down: a 1–3 page site plus iOS and Android apps'), 'package line follows the picker');

// Link Tree as the package: live offer, offer-first, custom lead-in.
store['outreach-var-package'].value = 'linktree';
store['outreach-var-package'].change();
ok(store['outreach-linktree-wrap'].hidden === true, 'Link Tree checkbox hidden when Link Tree is the package');
ok(store['outreach-offer-wrap'].hidden === false, 'offer controls shown for Link Tree');
ok(body().includes('Link Tree — $79 (normally $99–$199): a branded link-in-bio page with your logo, links, and social icons.'), 'summary line shows the offer price');
store['outreach-offer-lead'].checked = true;
store['outreach-offer-lead'].change();
ok(store['outreach-offer-lead-row'].hidden === false, 'lead-in dropdown appears');
ok(store['outreach-offer-oneoff'].hidden === true, 'one-off fields hidden when a live offer exists');
ok(body().includes('This month only: our Link Tree package is $79 (normally $99–$199) for the next 3 clients.'), 'offer-first line with default lead-in');
store['outreach-offer-lead-select'].value = '__custom';
store['outreach-offer-lead-select'].change();
store['outreach-offer-lead-custom'].value = 'For my first Hesperia clients';
store['outreach-offer-lead-custom'].input();
ok(body().includes('For my first Hesperia clients: our Link Tree package is $79'), 'custom lead-in used');
store['outreach-offer-lead-select'].value = 'This month only';
store['outreach-offer-lead-select'].change();

// No live offer → one-off offer for this message only.
sandbox.PackagePricing.offers.linktree.enabled = false;
store['outreach-offer-lead'].checked = false;
store['outreach-offer-lead'].change();
ok(body().includes('Link Tree — $99–$199:'), 'regular price when no offer');
store['outreach-offer-lead'].checked = true;
store['outreach-offer-lead'].change();
ok(store['outreach-offer-oneoff'].hidden === false, 'one-off offer fields appear when there is no live offer');
ok(body().includes('Link Tree — $99–$199:'), 'no one-off price yet → regular line stays');
ok(/below \$99/.test(store['outreach-offer-oneoff-note'].textContent), 'note asks for a price below the regular one');
store['outreach-offer-price'].value = '129';
store['outreach-offer-price'].input();
ok(body().includes('Link Tree — $99–$199:'), 'a price above regular is ignored');
store['outreach-offer-price'].value = '69';
store['outreach-offer-spots'].value = '3';
store['outreach-offer-ends'].value = '2026-11-30';
store['outreach-offer-ends'].change();
ok(body().includes('This month only: our Link Tree package is $69 (normally $99–$199) until Nov 30 or for the next 3 clients, whichever comes first.'),
  'one-off offer line uses price, spots and end date');
store['outreach-offer-lead'].checked = false;
store['outreach-offer-lead'].change();
ok(body().includes('Link Tree — $99–$199:'), 'unchecking drops the one-off offer');
sandbox.PackagePricing.offers.linktree.enabled = true;

// Hand edit survives a control change; only the generated line swaps.
store['outreach-var-package'].value = 'essential';
store['outreach-var-package'].change();
store['outreach-preview'].value = body().replace('Hey!', 'Hey there!');
store['outreach-preview'].input();
store['outreach-var-package'].value = 'standard';
store['outreach-var-package'].change();
ok(body().startsWith('Hey there!'), 'hand edit kept when a pricing control changes');
store['outreach-var-demo-select'].value = 'https://pizza.expo.app';
store['outreach-var-demo-select'].change();
ok(body().startsWith('Hey there!') && /Live example: https:\/\/pizza\.expo\.app\n\nStandard Plan/.test(body()),
  'picking a demo in an edited message inserts it before the package line');
store['outreach-var-demo-select'].value = '';
store['outreach-var-demo-select'].change();
ok(body().includes('Standard Plan — $150/mo, $0 down:') && !body().includes('Monthly Website Plan —'), 'generated line swapped inside the edited message');

// Saving that edit with Link Tree off keeps both tokens in the template.
const ask = sandbox.document.getElementById('outreach-ask-actions');
pick('no-site-ig-trades');          // triggers "Keep this edit?"
await new Promise(r => setTimeout(r, 0));
const update = ask.children.find(b => b.textContent === 'Update this script');
ok(!!update, 'edit prompt offers Update this script');
update.click();
await new Promise(r => setTimeout(r, 0));
const saved = scripts['no-site-ig'].text;
ok(saved.startsWith('Hey there!'), 'edit saved to the script');
ok(saved.includes('[package line]') && saved.includes('[link tree line]'), 'saved template keeps both block tokens');
ok(/\[demo line\]\n\n\[package line\]/.test(saved), 'saved template keeps the demo line, in order, even with No demo picked');
ok(!saved.includes('$150') && !saved.includes('Link Tree package is'), 'no hard-coded prices saved into the template');

// Call step keeps its spoken [package] phrase; vertical scripts stay untouched.
pick('no-site-ig');
store['outreach-steps'].children[3].click();
ok(body().includes('"For reference, our Standard Plan is $150/mo with $0 down. Nothing is billed until your site goes live."'), 'call step still uses the spoken [package] phrase');
ok(store['outreach-pricing-blocks'].hidden === true, 'pricing controls hidden on the call step');
store['outreach-steps'].children[0].click();
pick('restaurant');
ok(store['outreach-pricing-blocks'].hidden === true, 'pricing controls hidden on scripts without the blocks');

pick('grooming');
ok(store['outreach-var-demo-select'].value === 'https://pawshine.expo.app', 'niche script selects its own demo in the picker');
