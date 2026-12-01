# Prospect previews — rubenjimenez.dev/preview/<slug>/

Website previews built for prospects before they sign. Each one is a standalone mini-site: it doesn't load `style.css` or `script.js`, isn't part of the 20 shells, and `sync-spa-shells` never touches it. This README is not served: build-site.mjs skips `.md` files.

## Layout

```
preview/
  index.html            redirects /preview/ to the homepage (no public list of prospects)
  shared/
    preview-bar.css/js  "Website preview for <client> · built by CodeWithRuben · Book a call" bar
  <slug>/
    index.html          home
    <flow>/index.html   e.g. quote/, pickup/
    links/index.html    link-in-bio page
    img/                the client's images (compressed: ~1300px JPEG, logos as transparent PNG)
    og.jpg              1200×630 link card for IG DMs, texts and email
```

Live now: `fresno-indoor` (home, pickup, links) and `thank-you-hibachi` (home, quote, links).

## Rules every preview page follows (preflight checks them)

- `<meta name="robots" content="noindex, nofollow">`. `cloudflare/_headers` also sends `X-Robots-Tag: noindex` for `/preview/*`. Don't add `/preview` to robots.txt: crawlers have to fetch a page to see its noindex.
- Open Graph tags with `og:image` pointing at `https://rubenjimenez.dev/preview/<slug>/og.jpg`.
- `<body data-preview-client="Business Name">`, plus `/preview/shared/preview-bar.css` and `/preview/shared/preview-bar.js`.
- Never listed in `sitemap.xml`, and never linked from the public site.
- Links between pages use absolute paths: `/preview/<slug>/quote/`.

## Adding a preview

1. Design it in a Claude design canvas (home, the one flow that sells it, links page).
2. Convert each screen to `preview/<slug>/…/index.html` with the head block from an existing preview (noindex, OG tags, preview bar). Fixed-size phone screens become `max-width` columns; desktop screens get a `@media (max-width: 760px)` block.
3. Put the images in `img/`, make `og.jpg` (client logo + one photo + "Website preview / <Client> / Built by CodeWithRuben").
4. `npm run dev` and check each page on desktop and phone widths, then push a branch for a Cloudflare preview URL, then merge to `master`.

## Open tracking

`preview/shared/preview-bar.js` posts `{ slug, page }` to the public `previewOpen` Cloud Function (`functions/preview-opens.js`) on every page load on rubenjimenez.dev.

- It only counts **registered** slugs: set "Preview slug" on the prospect's card in Admin → Prospects (writes `agencyPreviews/<slug>`). Do this before sending the link.
- One admin push per visit (a 30-minute gap starts a new visit), switchable under Phone notifications → Preview opens. The card shows visits, last opened and pages seen.
- Your own opens don't count: any browser that signed in to admin, or that opened a preview with `?me=1` once, is skipped. The card's "Preview" link adds `?me=1` for you.

## When a prospect passes or signs

- Passed: delete `preview/<slug>/` in a normal commit. The URL starts returning the branded 404.
- Signed: the real build lives in its own repo/host; replace the preview folder with a redirect page to the client's live site, or delete it.
