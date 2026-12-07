# Pay QR page (`/pay`) — design

Date: 2026-12-07 · Size: small change

## Why
Ruben meets owners and clients in person. Some pay (deposit, first month) before they have a client portal. He needs to pull his phone out and let them scan a payment QR in two seconds, with no sign-in and nothing else on screen.

## Goals
- One tap from Ruben's home screen to a big, scannable QR.
- Switch between every method he takes (today: Zelle, PayPal, Venmo) with one tap.
- Handle shown under the QR as a fallback when a camera won't scan.
- One list of payment methods for the whole site, so adding or dropping a method is one edit.

## Non-goals
- No amounts, invoices, memos tied to a client, or payment tracking (that's the portal).
- No offline service worker; the browser cache is enough.
- Not linked from the public site, not in the sitemap, not indexed.

## Anti-goals
- Anything between "open" and "scan": no splash, no sign-in, no cookie banner, no extra copy.
- A third hand-kept copy of the methods list.

## Approaches
- **A. "Payments" tab inside admin.** Handles stay behind sign-in, but it takes sign-in plus navigation every time.
- **B. Standalone page at `/pay`, saved to the home screen. Picked by Ruben.** Fastest to open, works without admin sign-in. Trade-off: anyone with the link sees the handles. They aren't secret; the portal already shows them to every client.

## Design
- **`pay.html`** at the repo root, its own shell like `linktree.html` and `portal.html` (no `style.css`, no `script.js`, inline SVG only). Served at `/pay` and added to `PUBLIC` in `scripts/build-site.mjs`.
- **Layout (phone first):** method buttons on top (Zelle · PayPal · Venmo), one large QR on white below them (about 85% of the screen width), the handle under it, then one short line: "Add your business name in the note." Tapping the QR puts it alone on a full white screen; tapping again closes it. The last method used is remembered (`localStorage`) and opens first.
- **Look:** flat and dark like the portal, one accent color, no gradients, glow, emoji or all-caps labels. The QR always sits on pure white so it scans.
- **Home screen:** `pay.webmanifest` (name "Pay", `start_url: /pay`, standalone, the existing CWR icon) and `apple-touch-icon` / `apple-mobile-web-app-*` meta tags. The page has no admin code and no Firebase.
- **Not found by search:** `<meta name="robots" content="noindex, nofollow">` plus an `X-Robots-Tag: noindex` header for `/pay` in `cloudflare/_headers`. Not in the sitemap or `llms.txt`.
- **One list:** new `assets/js/payment-methods.js` sets `window.CwrPaymentMethods = [{ id, label, qr, handle, hint }]`. `client-portal.js` (its QR list) and `business-doc-shared.js` (its handle list) read from it instead of their own copies; `portal.html` and wherever `business-doc-shared.js` loads get the new script tag first. QR files stay in `assets/images/payments/`.
- **Check:** `npm run build`, open `localhost:8787/pay` at phone size, scan each QR with a real phone, confirm the portal pay screen and business docs still show the same methods, then run preflight.

## Left to the builder
Exact spacing and type sizes, the button style (match the portal pay screen), and the cache-busting `?v=` values.
