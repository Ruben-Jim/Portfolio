/**
 * Admin → Portfolio → "Live demos": picks and orders the screenshots in the home
 * page Demo reel box.
 *
 * Saves on each project (portfolioProjects/<id>/demoReel = 1, 2, 3 …, null = not shown),
 * like the Link Tree picks. The home page never reads the database for this:
 * `npm run sync-projects` writes scripts/data/demo-reel.json and stamps plain <img>
 * tags into index.html (the build does the same) (scripts/lib/demo-reel.mjs). So it stays $0/month.
 * Only projects with a still image in /assets can be picked (served by Cloudflare,
 * not Firebase Storage).
 */
(function (global) {
  'use strict';

  var doc = global.document;
  var MAX = 12; // scripts/lib/demo-reel.mjs MAX_SLIDES
  var drawer = null;
  var busy = false;
  var returnFocus = null;

  // ——— pure helpers (scripts/test-demo-reel.mjs) ———

  /** First still image in /assets. Same rule as scripts/lib/demo-reel.mjs localStill. */
  function localStill(r) {
    var list = [r && r.coverImageUrl, r && r.imageUrl].concat(Array.isArray(r && r.imageUrls) ? r.imageUrls : []);
    for (var i = 0; i < list.length; i++) {
      var s = String(list[i] || '').trim();
      if (/^\/?assets\/[^?#\s"'<>]+\.(png|jpe?g|webp)$/i.test(s)) return '/' + s.replace(/^\//, '');
    }
    return '';
  }

  /** { shown: picked in order, rest: everything else (pickable first) }. */
  function rows(all) {
    var list = (all || []).filter(function (r) { return r && r.id; }).map(function (r) {
      return {
        id: String(r.id),
        title: String(r.title || 'Project').trim(),
        image: localStill(r),
        order: Number(r.demoReel) > 0 ? Number(r.demoReel) : 0,
        isPrivate: String(r.visibility || '').toLowerCase() === 'private'
      };
    });
    var shown = list.filter(function (r) { return r.order && r.image; })
      .sort(function (a, b) { return a.order - b.order || a.title.localeCompare(b.title); })
      .slice(0, MAX);
    var shownIds = {};
    shown.forEach(function (r) { shownIds[r.id] = 1; });
    var rest = list.filter(function (r) { return !shownIds[r.id]; })
      .sort(function (a, b) { return (b.image ? 1 : 0) - (a.image ? 1 : 0) || a.title.localeCompare(b.title); });
    return { shown: shown, rest: rest };
  }

  /**
   * The writes for a new order: 1..N for the ids given, null for anything that had a
   * number and isn't in the list any more. Rewriting 1..N keeps it free of gaps and ties.
   */
  function orderPatch(all, ids) {
    var flat = {};
    var keep = {};
    ids.forEach(function (id, i) { keep[id] = 1; flat['portfolioProjects/' + id + '/demoReel'] = i + 1; });
    (all || []).forEach(function (r) {
      if (r && r.id && Number(r.demoReel) > 0 && !keep[r.id]) flat['portfolioProjects/' + r.id + '/demoReel'] = null;
    });
    return flat;
  }

  /** Ids the home page shows right now (stamped into this very page by the build). */
  function liveIds() {
    return Array.prototype.map.call(doc.querySelectorAll('.cwr-landing-demo-reel img[data-project-id]'), function (img) {
      return img.getAttribute('data-project-id');
    });
  }

  // ——— data ———

  function projects() {
    return Array.isArray(global.portfolioProjectsAll) ? global.portfolioProjectsAll : [];
  }

  function toast(msg, tone) {
    if (global.CwrUI && typeof global.CwrUI.toast === 'function') global.CwrUI.toast(msg, { tone: tone || 'success' });
  }

  async function save(ids, message) {
    if (busy) return;
    busy = true;
    setBusy(true);
    try {
      // If Portfolio fell back to its built-in list, those ids aren't in the database:
      // writing would create stub projects. Check every id first.
      for (var i = 0; i < ids.length; i++) {
        var snap = await global.rtdbGet(global.rtdbRef(global.rtdb, 'portfolioProjects/' + ids[i] + '/title'));
        if (!snap || !snap.exists()) throw new Error('a project isn’t saved in the database yet');
      }
      await global.rtdbUpdate(global.rtdbRef(global.rtdb), orderPatch(projects(), ids));
      // Keep the editor's copies current so a later project save carries the field.
      projects().forEach(function (r) {
        var at = ids.indexOf(String(r.id));
        if (at >= 0) r.demoReel = at + 1; else if (r.demoReel) r.demoReel = null;
      });
      if (typeof global.loadPortfolioProjectsFromRtdb === 'function') await global.loadPortfolioProjectsFromRtdb();
      if (message) toast(message);
    } catch (err) {
      console.error('Live demos:', err);
      toast('Couldn’t save: ' + (err && err.message ? err.message : 'try again'), 'error');
    }
    busy = false;
    setBusy(false);
    render();
  }

  // ——— drawer ———

  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function icon(name) {
    var i = el('ion-icon');
    i.setAttribute('name', name);
    i.setAttribute('aria-hidden', 'true');
    return i;
  }

  function build() {
    var overlay = el('div', 'lead-drawer-overlay');
    overlay.setAttribute('data-layer-backdrop', 'drawer');
    overlay.hidden = true;
    var box = el('aside', 'lead-drawer demo-reel-drawer');
    box.id = 'demo-reel-drawer';
    box.setAttribute('data-layer', 'drawer');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'demo-reel-title');
    box.tabIndex = -1;
    box.hidden = true;
    box.innerHTML =
      '<div class="lead-drawer-header">' +
        '<h3 class="h3" id="demo-reel-title">Live demos</h3>' +
        '<button type="button" class="lead-drawer-close" data-dr="close" aria-label="Close"><ion-icon name="close-outline" aria-hidden="true"></ion-icon></button>' +
      '</div>' +
      '<div class="lead-drawer-body has-scrollbar demo-reel-body" data-lenis-prevent>' +
        '<p class="demo-reel-lead">The rotating screenshots in the home page “Live demos” box. Each shows for 4 seconds, in this order.</p>' +
        '<div class="demo-reel-state" data-dr-state></div>' +
        '<h4 class="demo-reel-h">On the home page</h4>' +
        '<ol class="demo-reel-list" data-dr-shown></ol>' +
        '<h4 class="demo-reel-h">Add a project</h4>' +
        '<ul class="demo-reel-list" data-dr-rest></ul>' +
      '</div>';
    doc.body.appendChild(overlay);
    doc.body.appendChild(box);
    overlay.addEventListener('click', close);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-dr]');
      if (!b || b.disabled) return;
      var act = b.getAttribute('data-dr');
      var id = b.getAttribute('data-id');
      var ids = rows(projects()).shown.map(function (r) { return r.id; });
      var at = ids.indexOf(id);
      if (act === 'close') close();
      else if (act === 'add') {
        if (ids.length >= MAX) { toast('Up to ' + MAX + ' screenshots. Remove one first.', 'info'); return; }
        save(ids.concat([id]), 'Added. It goes live after sync + push.');
      } else if (act === 'remove') {
        ids.splice(at, 1);
        save(ids, 'Removed.');
      } else if (act === 'up' || act === 'down') {
        var to = at + (act === 'up' ? -1 : 1);
        if (at < 0 || to < 0 || to >= ids.length) return;
        ids.splice(to, 0, ids.splice(at, 1)[0]);
        save(ids, '');
      }
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer && !drawer.box.hidden) { e.stopPropagation(); close(); }
    }, true);
    doc.addEventListener('portfolioProjectsLoaded', function () { if (drawer && !drawer.box.hidden) render(); });
    drawer = {
      overlay: overlay,
      box: box,
      state: box.querySelector('[data-dr-state]'),
      shown: box.querySelector('[data-dr-shown]'),
      rest: box.querySelector('[data-dr-rest]')
    };
  }

  function setBusy(on) {
    if (drawer) drawer.box.classList.toggle('is-busy', on);
  }

  function row(r, i, count) {
    var li = el('li', 'demo-reel-row' + (r.image ? '' : ' is-disabled'));
    var thumb = el('span', 'demo-reel-thumb');
    if (r.image) {
      var img = el('img');
      img.src = r.image; img.alt = ''; img.loading = 'lazy';
      thumb.appendChild(img);
    }
    li.appendChild(thumb);
    var main = el('span', 'demo-reel-main');
    main.appendChild(el('span', 'demo-reel-name', (i >= 0 ? (i + 1) + '. ' : '') + r.title));
    var meta = [];
    if (!r.image) meta.push('Needs a still image in /assets (edit the project’s images)');
    if (r.isPrivate) meta.push('Private project');
    if (meta.length) main.appendChild(el('span', 'demo-reel-meta', meta.join(' · ')));
    li.appendChild(main);
    var btns = el('span', 'demo-reel-btns');
    function btn(act, label, iconName, disabled) {
      var b = el('button', 'demo-reel-btn');
      b.type = 'button';
      b.setAttribute('data-dr', act);
      b.setAttribute('data-id', r.id);
      b.setAttribute('aria-label', label + ': ' + r.title);
      b.title = label;
      b.disabled = !!disabled;
      b.appendChild(icon(iconName));
      btns.appendChild(b);
    }
    if (i >= 0) {
      btn('up', 'Move up', 'chevron-up-outline', i === 0);
      btn('down', 'Move down', 'chevron-down-outline', i === count - 1);
      btn('remove', 'Remove', 'close-outline');
    } else {
      btn('add', 'Add', 'add-outline', !r.image);
    }
    li.appendChild(btns);
    return li;
  }

  function render() {
    if (!drawer) return;
    var data = rows(projects());
    drawer.shown.replaceChildren();
    drawer.rest.replaceChildren();
    if (!data.shown.length) {
      drawer.shown.appendChild(el('li', 'demo-reel-empty', 'Nothing picked, so the home page shows the 8 built-in screenshots.'));
    }
    data.shown.forEach(function (r, i) { drawer.shown.appendChild(row(r, i, data.shown.length)); });
    if (!data.rest.length) drawer.rest.appendChild(el('li', 'demo-reel-empty', 'Every project is in the box.'));
    data.rest.forEach(function (r) { drawer.rest.appendChild(row(r, -1, 0)); });

    var saved = data.shown.map(function (r) { return r.id; }).join(',');
    var live = liveIds().join(',');
    var same = saved === live;
    drawer.state.className = 'demo-reel-state ' + (same ? 'is-live' : 'is-pending');
    drawer.state.innerHTML = same
      ? '<strong>The home page matches.</strong>'
      : '<strong>Saved, not on the home page yet.</strong> Run <code>npm run sync-projects</code>, then commit and push.';
  }

  function open() {
    if (!drawer) build();
    returnFocus = doc.activeElement;
    render();
    drawer.overlay.hidden = false;
    drawer.box.hidden = false;
    drawer.box.setAttribute('aria-hidden', 'false');
    doc.body.classList.add('lead-drawer-open');
    try { drawer.box.focus({ preventScroll: true }); } catch (e) { drawer.box.focus(); }
    if (!projects().length && typeof global.loadPortfolioProjectsFromRtdb === 'function') {
      global.loadPortfolioProjectsFromRtdb().then(render, function () {});
    }
  }

  function close() {
    if (!drawer || drawer.box.hidden) return;
    drawer.overlay.hidden = true;
    drawer.box.hidden = true;
    drawer.box.setAttribute('aria-hidden', 'true');
    if (!doc.querySelector('#lead-detail-drawer:not([hidden]), #prospect-edit-drawer:not([hidden])')) doc.body.classList.remove('lead-drawer-open');
    if (returnFocus && doc.contains(returnFocus)) { try { returnFocus.focus({ preventScroll: true }); } catch (e) { /* old browsers */ } }
  }

  function bindButton() {
    var b = doc.getElementById('demo-reel-btn');
    if (!b || b.dataset.bound) return;
    b.dataset.bound = '1';
    b.addEventListener('click', open);
  }

  global.CwrDemoReelAdmin = { open: open, _test: { localStill: localStill, rows: rows, orderPatch: orderPatch } };
  if (doc && doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', bindButton);
  else if (doc) bindButton();
})(typeof window !== 'undefined' ? window : globalThis);
