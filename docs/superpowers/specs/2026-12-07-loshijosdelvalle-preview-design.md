# Los Hijos Del Valle: premium Link Tree preview (design)

Date: 2026-12-07 · Status: draft, awaiting Ruben's approval

## Why
Los Hijos Del Valle (regional Mexican group, Fresno; IG @loshijosdelvalleoficial) use a free Linktree:
six gray buttons. Ruben knows the lead singer and will text him the link. The preview has to show, on
his own content, what a CWR premium Link Tree does that the free one can't. Three goals, all equal:
private-event bookings, getting people to shows, and streams.

## Goals
- The singer recognizes his band instantly: their logo, their portrait, their real flyers.
- The **next show** card is the hook, with two modes switched from the CWR bar:
  - **Public location**: the Nov 13 *En La Sierrona* video recording (Fri 6:30 PM, 364 S Lind Ave, Fresno;
    free if you follow the page). Map pin, Get directions, countdown.
  - **Private location**: the *Pero No Te Enamores* Fresno Rancho Party (Feb 14, doors 7 PM, all ages, BYOB,
    $10 parking, girls free till 8). The map is blurred with a lock and "La dirección se revela el día del evento"
    and a countdown to the reveal. The demo countdown is ~30 s and loops, so the pin visibly appears.
  - The card is labeled as an example ("Ejemplo: así se verá tu próximo show"), because there are no upcoming dates.
- **Past shows** appear in both modes: a swipeable row of real flyers (Pistolandia Fest · Sat Jul 11 · APCAL
  Rock'n Ranch, Madera; En La Sierrona · Nov 13; Pero No Te Enamores · Feb 14). A tap opens the full flyer.
- **Book us** is the main button and opens `/book/`: date, city, event type, number of guests, name, phone.
  Submitting shows "En tu página real, esto te llega directo al teléfono." Nothing is sent anywhere.
- Music: Spotify artist embed (artist 4gxg0E6iQwl6iNz2bxFYfT) plus album tiles for Sigue al Mando and
  La Última Parranda.
- Video: a live still with a play button that opens their YouTube channel (UCFoB5wC5NAG2kiZXj4Hhe9g).
- All current Linktree links are kept: TikTok, Facebook, YouTube, YouTube Music, Apple Music, Spotify, Instagram.
- Photo strip of live stills.
- Spanish first, with an EN/ES switch.

## Non-goals
- No real backend: no form delivery, no event admin, no analytics beyond the standard preview open tracking.
- Not a full band website. One link page plus the booking page.

## Anti-goals
- No unlabeled fake show dates (a shared preview must never send a fan to a show that doesn't exist).
- No CWR gold-on-black "agency" look that hides theirs. Their logo and flyers lead.
- Nothing that looks broken at 375px.

## Constraints
- Preview rules (`preview/README.md`, preflight): root-relative paths, noindex, OG tags with
  `og:image` = `https://loshijosdelvalle.rubenjimenez.dev/og.jpg`, `data-preview-client`, shared preview bar.
- Folder `preview/loshijosdelvalle/`; run `npm run build:previews` so `cloudflare/previews/wrangler.jsonc` lists it.
- Images are ones Ruben supplied (screenshots of their flyers, covers, logos, live stills); resized to ~1300px JPEG.
  Low-res stills are used small.
- Standalone page: no `style.css` / `script.js`.

## Approaches
1. **Hand-built standalone preview page** (picked). Same structure as the other previews, so preflight and the
   cwr-previews Worker already handle it. It borrows the premium Link Tree's feel but is written for a band.
2. Copy the $199 Link Tree template and reskin it: its sections (hours, reviews, FAQ) are for a business, so most
   of it would be rewritten.
3. Claude design canvas first: an extra round trip when the flyers and logo already set the look.

## Decided calls (Ruben)
Layout as sketched; Public/Private switch in the CWR bar; past shows in both modes; booking form; option 1.

## Builder's calls (Claude, correctable)
- Map: a Google Maps embed (no API key) with a CSS dark filter; "Get directions" opens Google Maps.
- Colors: black and gold from the logo and portrait.
- Top of the page: the gold circular group portrait plus the metallic logo.
- Slug `loshijosdelvalle`, matching their handle.
- The black-tee group photo is left out unless Ruben confirms it's them.
- Preview-bar switch: a small Public/Privado toggle added to this page's bar. The shared bar code is unchanged.
- og.jpg: portrait + logo + "Tu link, tus shows, tu música."

## Revision 12/07 (Ruben's feedback)
- Logo moved to a small top-left header (portrait + name + handle); share and EN/ES sit top-right. No big hero portrait.
- "Contrátanos" button is a slim pill.
- Social is icon-only (Instagram, TikTok, Facebook, YouTube), separate from Music.
- Music sits right under the booking button: compact Spotify player (152px) + Spotify / Apple Music / YT Music buttons. Album tiles dropped.
- En vivo plays their YouTube videos in place (official channel UC6MhzDWGfCl2qF6FxOSWyZA, five live videos, youtube-nocookie). Photo strip and the bottom link list dropped.

## Revision 2, 12/07
- Top row: "Agenda abierta" pill left, share + EN/ES right; logo (112px) centered under it with the name.
- Two icon rows: social (IG, TikTok, Facebook, YouTube), then music (Spotify, Apple Music, YT Music).
- Booking button: solid gold card, title + one-line subtitle + arrow. Slim 80px Spotify player under it (no scrolling list).
- Public countdown is one strip ("Empieza en 2d 04h 12m 30s"). Private mode hides it; the only countdown is on the locked map.
- Polish: no rotating rays, emojis, pulsing dot or glow; one solid gold; serif headings in sentence case; page scrollbar hidden.

## Revision 3, 12/07
- Booking is a full-width bar pinned to the bottom (flat, top border only, no shadow or blur): "Contrataciones · Bodas, XV años y bailes" + gold "Pedir fecha". The gold button and the link-row option are gone.
- Spotify stays at 80px (the smallest Spotify embed).
- The CWR preview bar (shared, all previews) now comes back on every page load; closing it lasts until refresh.

## Revision 4, 12/07
- CWR preview bar (shared, all previews) is one slim row: "Preview · CWR" (full text on desktop), Book a call, ×. Page tabs, where a preview has them, sit in a slim second row.
- This preview has no page tabs; its Public/Private switch sits inside the bar's single row.
- Page background: their valley-at-sunset image (from the logo art, cropped below the logo), fixed and darkened behind the whole page.
