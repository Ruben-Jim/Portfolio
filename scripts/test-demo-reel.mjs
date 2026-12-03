#!/usr/bin/env node
/**
 * Home page "Live demos" (Demo reel) test. Run from the repo root:
 *   node scripts/test-demo-reel.mjs
 *
 * Guards: only /assets still images can be picked ($0: no Firebase Storage), order,
 * the 12 cap, the admin's write patch (1..N, removed → null), the stamp into
 * index.html (picks, built-in fallback, timing for N, idempotent), and that
 * index.html as committed matches scripts/data/demo-reel.json.
 */
import fs from 'node:fs';
import vm from 'node:vm';
import { localStill, reelFromProjects, stampDemoReel, reelCss, readReel, BUILT_IN, MAX_SLIDES } from './lib/demo-reel.mjs';

let fails = 0;
function ok(cond, msg) {
  console.log((cond ? '✓ ' : '✗ ') + msg);
  if (!cond) fails++;
}

// Admin helpers run in a fake window.
const ctx = vm.createContext({ console, document: undefined });
vm.runInContext('var window = this;' + fs.readFileSync('assets/js/demo-reel-admin.js', 'utf8'), ctx);
const A = ctx.CwrDemoReelAdmin._test;

const projects = [
  { id: 'a', title: 'Barbershop', imageUrls: ['/assets/images/projects/barbershop/barbershop-1.webp'], demoReel: 2 },
  { id: 'b', title: 'Lawn Care', coverImageUrl: 'assets/images/projects/lawncare/lawncare-demo-poster.webp', demoReel: 1 },
  { id: 'c', title: 'Storage only', imageUrl: 'https://firebasestorage.googleapis.com/v0/b/x/o/y.webp', demoReel: 3 },
  { id: 'd', title: 'Video only', imageUrls: ['/assets/images/projects/x/clip.mp4'] },
  { id: 'e', title: 'Not picked', imageUrls: ['/assets/images/projects/e/e.webp'] }
];

ok(localStill(projects[1]) === '/assets/images/projects/lawncare/lawncare-demo-poster.webp', 'local image gets a leading slash');
ok(localStill(projects[2]) === '' && localStill(projects[3]) === '', 'Storage URLs and videos are not pickable (keeps it $0)');
ok(A.localStill(projects[0]) === localStill(projects[0]) && A.localStill(projects[2]) === '', 'admin and build use the same image rule');

const reel = reelFromProjects(projects);
ok(reel.map((r) => r.id).join() === 'b,a', 'reel: picked + local image only, in demoReel order (got ' + reel.map((r) => r.id).join() + ')');
const many = Array.from({ length: 20 }, (_, i) => ({ id: 'p' + i, title: 'P' + i, imageUrls: ['/assets/p' + i + '.webp'], demoReel: i + 1 }));
ok(reelFromProjects(many).length === MAX_SLIDES, 'reel caps at ' + MAX_SLIDES);

const rows = A.rows(projects);
ok(rows.shown.map((r) => r.id).join() === 'b,a', 'admin rows: shown in order');
ok(rows.rest[rows.rest.length - 1].image === '' && rows.rest[0].id === 'e', 'admin rows: pickable projects listed before ones without an image');

const patch = A.orderPatch(projects, ['a', 'e']);
ok(patch['portfolioProjects/a/demoReel'] === 1 && patch['portfolioProjects/e/demoReel'] === 2, 'patch writes 1..N in the new order');
ok(patch['portfolioProjects/b/demoReel'] === null && patch['portfolioProjects/c/demoReel'] === null, 'patch clears projects taken out');
ok(!('portfolioProjects/d/demoReel' in patch), 'patch leaves untouched projects alone');

const html = '<div class="x"><div class="cwr-landing-demo-reel" aria-hidden="true">\n<img src="/old.webp" alt="">\n</div><span>badge</span></div>';
const stamped = stampDemoReel(html, reel);
ok(stamped.includes('data-reel-n="2"') && stamped.includes('data-project-id="b"') && !stamped.includes('/old.webp'), 'stamp writes the picks');
ok(stamped.indexOf('lawncare') < stamped.indexOf('barbershop'), 'stamp keeps the order');
ok(stampDemoReel(stamped, reel) === stamped, 'stamp is idempotent');
const fallback = stampDemoReel(stamped, []);
ok(fallback.includes('data-reel-n="' + BUILT_IN.length + '"') && !fallback.includes('data-project-id'), 'no picks → the built-in screenshots');
ok(fallback.includes('<span>badge</span>'), 'stamp leaves the rest of the page alone');
ok(reelCss(8).includes('32s') && reelCss(8).includes('nth-child(8){animation-delay:28s}') && !reelCss(8).includes('nth-child(9)'), 'timing: 4s per screenshot, no empty slots');
ok(reelCss(1).includes('animation:none'), 'one screenshot: no animation');
ok(BUILT_IN.every((u) => fs.existsSync('.' + u)), 'built-in screenshots exist');

// The committed page matches the committed picks.
const page = fs.readFileSync('index.html', 'utf8');
ok(stampDemoReel(page, readReel()) === page, 'index.html matches scripts/data/demo-reel.json (else run npm run build)');
ok(readReel().every((s) => fs.existsSync('.' + s.image)), 'every picked screenshot exists in /assets');

console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
