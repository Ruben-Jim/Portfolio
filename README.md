# vCard - Personal portfolio

![GitHub repo size](https://img.shields.io/github/repo-size/codewithsadee/vcard-personal-portfolio)
![GitHub stars](https://img.shields.io/github/stars/codewithsadee/vcard-personal-portfolio?style=social)
![GitHub forks](https://img.shields.io/github/forks/codewithsadee/vcard-personal-portfolio?style=social)
[![Twitter Follow](https://img.shields.io/twitter/follow/codewithsadee_?style=social)](https://twitter.com/intent/follow?screen_name=codewithsadee_)
[![YouTube Video Views](https://img.shields.io/youtube/views/SoxmIlgf2zM?style=social)](https://youtu.be/SoxmIlgf2zM)

vCard is a fully responsive personal portfolio website, responsive for all devices, built using HTML, CSS, and JavaScript.

## Admin Dashboard Setup

### Firebase Configuration

1. **Deploy Firestore Rules:**
   - Go to Firebase Console → Firestore Database → Rules
   - Copy the contents of `firestore.rules` and paste them
   - Click "Publish"

2. **Testing Locally:**
   - The app works locally but Firestore may have CORS issues with `file://` protocol
   - For full functionality, deploy to a web server or use `python -m http.server` for local testing

### Admin Access

- **URL:** Open `/admin` on the main site. `/admin` redirects to `/admin/`, a copy of [`index.html`](index.html) that the build makes (see Hosting below).
- **Sign-in:** Username **`admin`** / password **`admin123`** (configured in `ADMIN_CREDENTIALS` in [`assets/js/config.js`](assets/js/config.js)). Session is stored in the browser (`sessionStorage`).
- **Firebase data:** Contact messages (Firestore), DM inbox (RTDB `dm/*`), pipeline, and portfolio admin writes use **open rules** while auth is local-only. The admin UI is still gated by `ADMIN_CREDENTIALS`. Deploy rules after changes: `firebase deploy --only firestore:rules,database`.
- **Security:** Anyone with your Firebase web API key could read/write admin collections until you re-enable Firebase Auth and tighten `firestore.rules` / `database.rules.json`.
- **Cloud Functions:** Testimonial invites and admin reply email still require a Firebase ID token (`getAdminIdToken`) — those stay unavailable until Firebase admin sign-in is added back.
- **Features:** Contact messages, blog/portfolio admin, pipeline CRM, testimonial invites, DM inbox (where enabled).

Deploy rules, RTDB rules, and functions after changing allowlists (the site itself deploys from Cloudflare on push, not Firebase Hosting):

```bash
firebase deploy --only firestore:rules,database,functions
```

Admin-only emails (`admin_reply`, `testimonial_request`) require a valid Firebase ID token; public contact/hire-me forms stay unauthenticated.

### Hosting (Cloudflare Workers static assets)

`rubenjimenez.dev` is served by a Cloudflare Worker (`rubenjimenez-dev`) with static assets only, configured in [`wrangler.jsonc`](wrangler.jsonc). It serves **only** `_site/`, never the repo root.

- `npm run build` ([`scripts/build-site.mjs`](scripts/build-site.mjs)) copies the public files into `_site/`, generates the route pages (copies of `index.html` with per-route SEO), the project pages and `404.html` there (they are not in the repo: edit `index.html` only), and copies [`cloudflare/_headers`](cloudflare/_headers) and [`cloudflare/_redirects`](cloudflare/_redirects) to its root. It fails if anything private leaks in.
- **Auto deploys:** Cloudflare Workers Builds is connected to GitHub `Ruben-Jim/Portfolio`. A push to `master` deploys production; other branches upload a version with a preview URL.
- **Local:** `npm run dev` (build + `wrangler dev`, `localhost:8787`). Serving the repo root directly has no route pages. By hand: `npm run deploy:preview` (version upload) or `npm run deploy` (production).
- **Routes:** `/about` → 307 `/about/` (folder shell, 200). `/linktree` serves `linktree.html`; `/linktree.html` → 307 `/linktree` (query strings kept). Unknown paths → branded `404.html` with status 404. `/review/<code>` → 302 `/testimonial?token=<code>`, and `/portal/<token>` renders the portal (`cloudflare/_redirects`).
- **Headers:** noindex on admin/portal/messages/get/testimonial/preview, security headers, year-long cache on `?v=` JS/CSS, one day on images (`cloudflare/_headers`).
- Preflight fails if `wrangler.jsonc` points anywhere but `./_site` or the `_headers`/`_redirects` copy is gone.

GitHub Pages served the repo root until 2026-11-30, when DNS moved to Cloudflare; it's unpublished, and `CNAME` and the Firebase Hosting config are gone. The site is not on Firebase Hosting either.

### Troubleshooting

- **A page 404s on Cloudflare but the file exists:** check its folder or file is in `PUBLIC` in `scripts/build-site.mjs`, then `npm run build` and look in `_site/`.
- **Messages not showing:** Sign in with `ADMIN_CREDENTIALS`, run `firebase deploy --only firestore:rules,database`, then hard refresh.
- **DM inbox empty:** Deploy database rules; confirm `databaseURL` in config.js; use **Open DM inbox** after admin sign-in.
- **Invalid username/password:** Uses `ADMIN_CREDENTIALS` (default `admin` / `admin123`).
- **CORS issues:** Deploy to a web server instead of running locally with `file://`
- **Permission errors:** Deploy `firestore.rules` and `database.rules.json` (`firebase deploy --only firestore:rules,database`)

## Demo

![vCard Desktop Demo](./website-demo-image/desktop.png "Desktop Demo")
![vCard Mobile Demo](./website-demo-image/mobile.png "Mobile Demo")

## Prerequisites

Before you begin, ensure you have met the following requirements:

* [Git](https://git-scm.com/downloads "Download Git") must be installed on your operating system.

## Installing vCard

To install **vCard**, follow these steps:

Linux and macOS:

```bash
sudo git clone https://github.com/codewithsadee/vcard-personal-portfolio.git
```

Windows:

```bash
git clone https://github.com/codewithsadee/vcard-personal-portfolio.git
```

## Contact

If you want to contact me you can reach me at [Twitter](https://www.x.com/codewithsadee_).

## License

MIT
