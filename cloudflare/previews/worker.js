/**
 * cwr-previews: serves every prospect preview from one Worker.
 *   https://<slug>.rubenjimenez.dev/<path>  →  asset /<slug>/<path>
 *   https://<slug>.rubenjimenez.dev/shared/* →  asset /shared/*   (the CWR preview bar)
 * Assets come from _site_previews/ (scripts/build-previews.mjs). The Worker only
 * maps hostnames to folders and adds headers: no data, no secrets, no network calls.
 */
const DOMAIN = '.rubenjimenez.dev';
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,58}$/;
const HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN'
};

function withHeaders(res, extra) {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(Object.assign({}, HEADERS, extra))) out.headers.set(k, v);
  return out;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    const slug = host.endsWith(DOMAIN) ? host.slice(0, -DOMAIN.length) : '';
    if (!SLUG_RE.test(slug) || slug === 'shared') return Response.redirect('https://rubenjimenez.dev/', 302);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });

    const shared = url.pathname.startsWith('/shared/');
    const assetUrl = new URL((shared ? '' : '/' + slug) + url.pathname + url.search, url.origin);
    const res = await env.ASSETS.fetch(new Request(assetUrl, request));

    // html_handling redirects (/pickup → /pickup/) point at /<slug>/…: strip the folder.
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('Location') || '/';
      const path = new URL(loc, url.origin).pathname;
      const clean = path.startsWith('/' + slug + '/') ? path.slice(slug.length + 1) : path === '/' + slug ? '/' : path;
      return withHeaders(new Response(null, { status: res.status, headers: { Location: clean + url.search } }));
    }
    if (res.status === 404) {
      // Unknown preview (no folder) → homepage. Unknown page in a real preview → its home.
      const home = await env.ASSETS.fetch(new Request(new URL('/' + slug + '/', url.origin), request));
      return Response.redirect(home.ok ? `https://${host}/` : 'https://rubenjimenez.dev/', 302);
    }
    const immutable = /\/(img)\//.test(url.pathname) || /\.(jpg|png|webp)$/.test(url.pathname);
    return withHeaders(res, immutable ? { 'Cache-Control': 'public, max-age=86400' } : {});
  }
};
