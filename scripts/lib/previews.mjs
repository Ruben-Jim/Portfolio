/**
 * Prospect previews: preview/<slug>/ → https://<slug>.rubenjimenez.dev/
 * Shared by build-site.mjs (old /preview/ redirects), build-previews.mjs (the
 * cwr-previews Worker) and preflight.mjs. See preview/README.md.
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const PREVIEW_DOMAIN = 'rubenjimenez.dev';
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,58}$/;
// Subdomains a prospect slug may never take.
export const RESERVED = new Set([
  'www', 'admin', 'api', 'app', 'mail', 'email', 'smtp', 'imap', 'pop', 'mx', 'ftp', 'cdn', 'static',
  'assets', 'portal', 'blog', 'docs', 'shop', 'store', 'kits', 'status', 'dev', 'staging', 'test',
  'preview', 'previews', 'shared', 'links', 'send', 'bounce', 'resend', 'click', 'track'
]);

export function slugProblem(slug) {
  if (!SLUG_RE.test(slug)) return 'use lowercase letters, numbers and dashes';
  if (RESERVED.has(slug)) return 'reserved name';
  if (/^(demo|build)-/.test(slug)) return 'demo-* and build-* are for templates and client builds';
  return '';
}

/** Slugs = folders in preview/ that have an index.html (shared/ is the bar). */
export function listPreviews(root) {
  const dir = join(root, 'preview');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => n !== 'shared' && statSync(join(dir, n)).isDirectory() && existsSync(join(dir, n, 'index.html')))
    .sort();
}

export const previewHost = (slug) => `${slug}.${PREVIEW_DOMAIN}`;
export const previewUrl = (slug) => `https://${previewHost(slug)}/`;
