# Link Tree "My shows": clients edit their own upcoming events (design)

Date: 2026-12-07 · Status: approved by Ruben (short design)

## Why
A band's Link Tree is static except for one thing: upcoming shows. Today the next-show card is typed into the
HTML, so every new date means Ruben edits a file and pushes. The band should add and change shows themselves,
from their phone, without texting Ruben. First client: Los Hijos Del Valle (`preview/loshijosdelvalle/`).

## Goals
- A "My shows" card in the existing client portal (`portal.html`, private link `agencyClientPortals/<token>`):
  add, edit, delete a show.
- Show fields: event name, venue, date, start time, optional doors time, address, public/private, unlock time
  (private only), flyer image, one-line note ("Gratis si nos sigues"), optional ticket/info link.
- The Link Tree page loads upcoming shows from a public Cloud Function: next show in the show card, shows whose
  date has passed move to the past-shows rail on their own.
- Private shows: the function sends the address only after the unlock time. Before that the page shows the
  blurred map + countdown (same as the preview demo). The address is never in the page or a public database path.
- Reusable for every future Link Tree client, not band-specific code paths.

## Non-goals
- Ticket sales, fan accounts, RSVP lists.
- Editing anything else on the Link Tree (links, bio, colors) from the portal.

## Anti-goals
- A private address that can be found early (view-source, network tab, open database rule).
- One client able to read or change another client's shows.
- Per-visit cost that grows with traffic on Ruben's side.

## Constraints
- Writes go through `functions/portal-api.js` with the portal token (server-checked, project-scoped), like every
  other portal action. Data lives under the client's project in RTDB; rules keep it admin/function-only.
- `portal.html` is its own shell (no `style.css`, no ionicons: inline SVG).
- Functions/rules changes need a deploy, and Ruben approves every `firebase deploy`.
- Flyers: shrink before upload (~200 KB) to stay far inside Storage's free downloads.

## Hosting (decided)
- Preview stays on `<slug>.rubenjimenez.dev` (cwr-previews Worker).
- A sold Link Tree becomes its own static-only Cloudflare site (no Worker script, so the Workers 100k/day
  request limit never applies): `<slug>.pages.dev` or the client's own domain. $0 to Ruben at any realistic scale.
- EAS (`.expo.app`) was compared and rejected: 100k requests/month shared quota, overage billing, separate manual
  deploys, plain HTML untested there. EAS stays for real Expo apps.

## Price (decided)
- "My shows" is a monthly add-on on top of the one-time Link Tree: **$17/mo or $14/mo billed yearly ($168/yr)**,
  matching Linktree Pro. Goes in the admin Pricing tab as an add-on (no hand-typed figures in files).

## Approaches
1. **"My shows" in the client portal** (picked): server-checked private link, revocable from admin, works for all
   clients.
2. A bare secret edit link: faster, but anyone with the link can edit.
3. Band texts Ruben, Ruben edits: no build, but keeps the work on Ruben.

## Left to the builder
- Exact RTDB path and shape (e.g. `agencyProjects/<id>/linktreeShows/<showId>`) and the public function's
  lookup key (site slug → project).
- Caching on the public function (short `Cache-Control`) and the time-zone handling (America/Los_Angeles).
- Portal UI details, flyer upload path and resize step.
