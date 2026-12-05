#!/usr/bin/env node
/**
 * Makes the WebM copy of every project video. The site plays WebM only (assets/js/media-url.js
 * turns any .mp4/.mov path into its .webm twin in Firebase Storage), so each clip needs one.
 *
 *   node scripts/encode-webm.mjs            # encode clips whose .webm is missing or older than the source
 *   node scripts/encode-webm.mjs --force    # re-encode every clip that has an .mp4/.mov source
 *   node scripts/encode-webm.mjs --dry      # list what would be encoded
 *
 * VP9, at most 1280 px wide (cards never show wider; phone clips keep their size), CRF 36 (40/44 if needed so it is never bigger than the source),
 * audio kept as Opus only if the source has it. Then run `npm run upload-media`.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync, existsSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const DIRS = ['assets/images/projects', 'assets/video'];
const force = process.argv.includes('--force');
const dry = process.argv.includes('--dry');

function walk(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(mp4|mov)$/i.test(name)) out.push(p);
  }
  return out;
}

const hasAudio = (f) =>
  execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', f]).toString().trim() !== '';

let done = 0, skipped = 0, failed = 0;
for (const src of DIRS.flatMap((d) => walk(join(ROOT, d)))) {
  const out = src.replace(/\.(mp4|mov)$/i, '.webm');
  const rel = out.slice(ROOT.length + 1);
  if (!force && existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs) { skipped++; continue; }
  if (dry) { console.log('would encode ' + rel); done++; continue; }
  const tmp = out + '.part.webm';
  try {
    const audio = hasAudio(src) ? ['-c:a', 'libopus', '-b:a', '64k'] : ['-an'];
    // CRF 36 first; small, already tight H.264 clips can come out bigger, so step up until
    // the WebM is no bigger than its source (40 looks the same at card size).
    for (const crf of ['36', '40', '44']) {
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src,
        '-vf', "scale='min(1280,iw)':-2", '-c:v', 'libvpx-vp9', '-crf', crf, '-b:v', '0',
        '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', '-pix_fmt', 'yuv420p', ...audio, tmp]);
      if (statSync(tmp).size <= statSync(src).size) break;
    }
    renameSync(tmp, out);
    console.log('✓ ' + rel + '  ' + (statSync(src).size / 1048576).toFixed(1) + 'MB → ' + (statSync(out).size / 1048576).toFixed(1) + 'MB');
    done++;
  } catch (e) {
    rmSync(tmp, { force: true });
    console.log('✗ ' + rel + ': ' + e.message.split('\n')[0]);
    failed++;
  }
}
console.log(`\n${dry ? 'Would encode' : 'Encoded'} ${done}, up to date ${skipped}, failed ${failed}.`);
process.exit(failed ? 1 : 0);
