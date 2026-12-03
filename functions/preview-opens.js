/**
 * Prospect preview tracking: rubenjimenez.dev/preview/<slug>/ pages call the
 * public previewOpen endpoint (preview/shared/preview-bar.js) when a prospect
 * opens one.
 *
 * Only registered previews count: agencyPreviews/<slug>/client must exist (set
 * from Admin → Prospects → a prospect's "Preview slug"). Unknown slugs are
 * ignored, so random requests can't create records.
 *
 * agencyPreviews/<slug> = {
 *   client, prospectId, updatedAt,               (written by admin)
 *   stats: { opens, visits, firstOpenedAt, lastOpenedAt, lastVisitAt,
 *            lastPage, pages: { home, quote, pickup, links } }   (written here)
 * }
 * A "visit" is a run of page views with no gap longer than VISIT_GAP_MS. Ruben
 * gets one push per visit, never one per page view.
 */
const VISIT_GAP_MS = 30 * 60 * 1000;
const PAGES = ["home", "quote", "pickup", "request", "links"];
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,58}$/;

function badRequest(msg) {
  const err = new Error(msg);
  err.status = 400;
  return err;
}

function cleanInput(body) {
  const slug = String((body && body.slug) || "").trim().toLowerCase();
  if (!SLUG_RE.test(slug)) throw badRequest("Unknown preview.");
  const page = String((body && body.page) || "home").trim().toLowerCase();
  return { slug, page: PAGES.indexOf(page) >= 0 ? page : "home" };
}

/** Pure: the next stats object after one page view at `now`. */
function nextStats(cur, page, now) {
  const s = Object.assign({ opens: 0, visits: 0, pages: {} }, cur || {});
  s.pages = Object.assign({}, s.pages);
  const last = Number(s.lastOpenedAt) || 0;
  if (!last || now - last > VISIT_GAP_MS) {
    s.visits = (Number(s.visits) || 0) + 1;
    s.lastVisitAt = now;
  }
  s.opens = (Number(s.opens) || 0) + 1;
  s.pages[page] = (Number(s.pages[page]) || 0) + 1;
  if (!s.firstOpenedAt) s.firstOpenedAt = now;
  s.lastOpenedAt = now;
  s.lastPage = page;
  return s;
}

/**
 * @param db     admin.database()
 * @param body   { slug, page }
 * @param now    Date.now()
 * @param notify (stats-event) => void, called once per new visit
 */
async function handle(db, body, now, notify) {
  const { slug, page } = cleanInput(body);
  const ref = db.ref("agencyPreviews/" + slug);
  const client = (await ref.child("client").once("value")).val();
  if (!client) return { tracked: false };
  const res = await ref.child("stats").transaction((cur) => nextStats(cur, page, now));
  const stats = res && res.snapshot ? res.snapshot.val() : null;
  const newVisit = !!(stats && Number(stats.lastVisitAt) === now);
  if (newVisit && typeof notify === "function") {
    await notify({ slug, client: String(client), page, visits: Number(stats.visits) || 1 });
  }
  return { tracked: true };
}

module.exports = { handle, nextStats, cleanInput, VISIT_GAP_MS, PAGES };
