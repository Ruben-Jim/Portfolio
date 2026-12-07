/**
 * Link Tree "My shows": a client's upcoming events, edited in the client
 * portal (portal-api.js saveShow / deleteShow) and read by their Link Tree
 * page through the public linktreeShows endpoint (handle below).
 *
 *   linktreeSites/<slug>              = { projectId }   (admin, project editor)
 *   linktreeShows/<projectId>/<id>    = Show            (portal-api only)
 *
 * Both paths are admin-only in database.rules.json. The public view never
 * sends a private show's address or coordinates before its unlock time, nor
 * after the show is over (a private party is often someone's home).
 */
const TZ = "America/Los_Angeles";
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,58}$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MAX_UPCOMING = 10;
const MAX_PAST = 12;
const SECRET_FIELDS = ["address", "lat", "lng", "mapsUrl"];

function badRequest(msg) {
  const err = new Error(msg);
  err.status = 400;
  return err;
}

function str(v, max) { return String(v == null ? "" : v).trim().slice(0, max); }

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const offFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "shortOffset" });

/** 'YYYY-MM-DD' of `ms` on a Fresno wall calendar. */
function pacificDay(ms) { return dayFmt.format(new Date(ms)); }

// Minutes Fresno is behind UTC at instant `ms` (480 in winter, 420 in summer).
function offsetMinutes(ms) {
  const name = offFmt.formatToParts(new Date(ms)).find((p) => p.type === "timeZoneName").value; // "GMT-8"
  const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(name);
  if (!m) return 0;
  const mins = Number(m[2]) * 60 + Number(m[3] || 0);
  return m[1] === "-" ? mins : -mins;
}

/** Fresno wall time `date` + `start` as epoch ms (DST-correct). */
function showStartMs(show) {
  const [y, mo, d] = String(show.date).split("-").map(Number);
  const [h, mi] = String(show.start || "00:00").split(":").map(Number);
  const asUtc = Date.UTC(y, mo - 1, d, h, mi);
  // Guess with the offset at that wall time, then correct once (DST edges).
  let ms = asUtc + offsetMinutes(asUtc) * 60000;
  ms = asUtc + offsetMinutes(ms) * 60000;
  return ms;
}

function validDay(s) {
  const m = DATE_RE.exec(s);
  if (!m) return false;
  const dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return dt.getUTCFullYear() === +m[1] && dt.getUTCMonth() === +m[2] - 1 && dt.getUTCDate() === +m[3];
}

function num(v) {
  const n = Number(v);
  return v === null || v === undefined || v === "" || !isFinite(n) ? null : n;
}

/** A show as saved. Throws a 400 with a message the client can read. */
function cleanShow(input, now) {
  const i = input || {};
  const show = {
    id: str(i.id, 40),
    title: str(i.title, 80),
    venue: str(i.venue, 80),
    date: str(i.date, 10),
    start: str(i.start, 5),
    doors: str(i.doors, 5),
    address: str(i.address, 160),
    lat: num(i.lat),
    lng: num(i.lng),
    isPrivate: i.isPrivate === true,
    unlockAt: null,
    flyerUrl: str(i.flyerUrl, 600),
    note: str(i.note, 120),
    link: str(i.link, 300),
    createdAt: Number(i.createdAt) || now,
    updatedAt: now,
  };
  if (!show.title) throw badRequest("Add the event name.");
  if (!validDay(show.date)) throw badRequest("Pick a real date.");
  if (!TIME_RE.test(show.start)) throw badRequest("Add the start time.");
  if (show.doors && !TIME_RE.test(show.doors)) throw badRequest("Doors time looks wrong.");
  if (show.link && !/^https:\/\/[^\s]+$/i.test(show.link)) throw badRequest("The ticket/info link must start with https://");
  if (show.flyerUrl && !/^https:\/\//i.test(show.flyerUrl)) show.flyerUrl = "";
  if (show.isPrivate) {
    const at = num(i.unlockAt);
    if (!at) throw badRequest("Pick when the address shows up.");
    if (at > showStartMs(show)) throw badRequest("The address has to show up before the event starts.");
    show.unlockAt = at;
  }
  return show;
}

function toPublic(show, now, isPast) {
  const out = Object.assign({}, show);
  delete out.createdAt;
  delete out.updatedAt;
  out.startMs = showStartMs(show);
  out.mapsUrl = show.address ? "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(show.address) : "";
  out.locked = !!show.isPrivate && now < Number(show.unlockAt || 0);
  if (show.isPrivate && (out.locked || isPast)) SECRET_FIELDS.forEach((k) => delete out[k]);
  return out;
}

/** { upcoming, past } as the Link Tree page shows them. */
function publicView(shows, now) {
  const today = pacificDay(now);
  const list = (shows || []).filter((s) => s && validDay(s.date) && TIME_RE.test(s.start || ""));
  const upcoming = list.filter((s) => s.date >= today)
    .sort((a, b) => showStartMs(a) - showStartMs(b)).slice(0, MAX_UPCOMING)
    .map((s) => toPublic(s, now, false));
  const past = list.filter((s) => s.date < today)
    .sort((a, b) => showStartMs(b) - showStartMs(a)).slice(0, MAX_PAST)
    .map((s) => toPublic(s, now, true));
  return { upcoming, past };
}

/**
 * Public endpoint body: { slug }. Unknown slugs get an empty list, not an
 * error, so the page simply keeps its built-in content.
 */
async function handle(db, body, now) {
  const slug = str(body && body.slug, 60).toLowerCase();
  if (!SLUG_RE.test(slug)) throw badRequest("Unknown page.");
  const site = (await db.ref("linktreeSites/" + slug).once("value")).val();
  const projectId = site && str(site.projectId, 80);
  if (!projectId || /[.#$\[\]\/]/.test(projectId)) return { upcoming: [], past: [] };
  const shows = (await db.ref("linktreeShows/" + projectId).once("value")).val() || {};
  return publicView(Object.values(shows), now);
}

module.exports = { cleanShow, publicView, handle, pacificDay, showStartMs, SLUG_RE };
