/* Los Hijos Del Valle: where the show list comes from.
 *
 *   LhvShows.load(slug) → Promise<{ upcoming, past }>   never rejects
 *
 * 1. Shows typed on this preview's /shows/ demo page (saved in this browser
 *    only, so a prospect can try "My shows" without an account).
 * 2. Otherwise the band's real shows from the public linktreeShows function
 *    (functions/linktree-shows.js): private addresses only after unlock.
 * Nothing saved anywhere → empty lists, and the page keeps its example show.
 *
 *   LhvShows.demo.get() / .set(list) / .clear()   the /shows/ page's storage
 */
(function () {
  var API = 'https://us-central1-portfolio-2578e.cloudfunctions.net/linktreeShows';
  var DEMO_KEY = 'lhv-demo-shows';
  var TZ = 'America/Los_Angeles';

  function pacificDay(ms) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
  }

  var demo = {
    get: function () {
      try { var v = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
    },
    set: function (list) { try { localStorage.setItem(DEMO_KEY, JSON.stringify(list || [])); } catch (e) {} },
    clear: function () { try { localStorage.removeItem(DEMO_KEY); } catch (e) {} }
  };

  // Same split as the server's publicView (the demo is the visitor's own data,
  // so nothing needs hiding: a locked show just keeps its pin back on the page).
  function demoView(list, now) {
    var today = pacificDay(now);
    var all = list.filter(function (s) { return s && s.date && s.start; }).map(function (s) {
      var out = Object.assign({}, s);
      out.startMs = new Date(s.date + 'T' + s.start).getTime();
      out.locked = !!s.isPrivate && now < Number(s.unlockAt || 0);
      out.mapsUrl = s.address ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(s.address) : '';
      return out;
    });
    return {
      upcoming: all.filter(function (s) { return s.date >= today; }).sort(function (a, b) { return a.startMs - b.startMs; }).slice(0, 10),
      past: all.filter(function (s) { return s.date < today; }).sort(function (a, b) { return b.startMs - a.startMs; }).slice(0, 12),
      demo: true
    };
  }

  function load(slug) {
    var local = demo.get();
    if (local.length) return Promise.resolve(demoView(local, Date.now()));
    if (!slug) return Promise.resolve({ upcoming: [], past: [] });
    return fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: slug })
    }).then(function (r) { return r.json(); }).then(function (d) {
      return d && d.ok ? { upcoming: d.upcoming || [], past: d.past || [] } : { upcoming: [], past: [] };
    }).catch(function () { return { upcoming: [], past: [] }; });
  }

  window.LhvShows = { load: load, demo: demo };
})();
