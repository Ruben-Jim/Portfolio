/**
 * Client portal: "My shows" for Link Tree clients (projects with a
 * linktreeSlug). Add, edit and delete upcoming events; the Link Tree page
 * reads them through the public linktreeShows function.
 *
 * Every read and write goes through portalApi (functions/portal-api.js:
 * listShows / saveShow / deleteShow), which checks the portal link. portal.html
 * has no style.css, ionicons or admin-ui.js, so styles live here and icons are
 * inline SVG.
 *
 *   PortalShows.renderSectionHtml(project) → '' unless project.linktreeSlug
 *   PortalShows.mount(rootEl, portalApi)   → loads the list, wires the form
 */
(function () {
  'use strict';

  var TZ = 'America/Los_Angeles';
  var MAX_SIDE = 1200;
  var MAX_CHARS = 600000;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var CSS =
    '.ps-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}' +
    '.ps-head h2{margin:0!important}' +
    '.ps-lead{margin:0 0 14px;color:var(--light-gray-70);font-size:var(--fs-8);line-height:1.5}' +
    '.ps-list{display:flex;flex-direction:column;gap:10px}' +
    '.ps-row{display:flex;gap:12px;align-items:flex-start;padding:10px;border:1px solid var(--jet);border-radius:10px}' +
    '.ps-thumb{width:56px;height:56px;border-radius:8px;object-fit:cover;background:var(--onyx);flex:none}' +
    '.ps-info{flex:1;min-width:0}' +
    '.ps-title{color:var(--white-1);font-weight:600;font-size:var(--fs-7);margin:0 0 2px}' +
    '.ps-meta{color:var(--light-gray-70);font-size:var(--fs-8);margin:0;line-height:1.45}' +
    '.ps-tag{display:inline-block;margin-top:4px;font-size:12px;color:var(--orange-yellow-crayola)}' +
    '.ps-past .ps-title,.ps-past .ps-meta{opacity:.55}' +
    '.ps-actions{display:flex;flex-direction:column;gap:6px;flex:none}' +
    '.ps-link{background:none;border:1px solid var(--jet);color:var(--light-gray);border-radius:8px;padding:6px 10px;font:500 12px var(--ff-poppins);cursor:pointer}' +
    '.ps-link.is-danger{color:hsl(0,72%,72%)}' +
    '.ps-empty{color:var(--light-gray-70);font-size:var(--fs-8);margin:0}' +
    '.ps-form{display:grid;gap:12px;margin-top:14px;padding-top:14px;border-top:1px solid var(--jet)}' +
    '.ps-form[hidden]{display:none}' +
    '.ps-form label{display:grid;gap:6px;color:var(--light-gray);font-size:var(--fs-8)}' +
    '.ps-form input[type=text],.ps-form input[type=url],.ps-form input[type=date],.ps-form input[type=time],.ps-form input[type=datetime-local]{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:8px;border:1px solid var(--jet);background:var(--smoky-black);color:var(--white-1);font:400 15px var(--ff-poppins)}' +
    '.ps-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
    '.ps-check{display:flex!important;grid-template-columns:none!important;align-items:center;gap:10px!important}' +
    '.ps-flyer-prev{width:96px;border-radius:8px;display:block}' +
    '.ps-msg{margin:0;font-size:var(--fs-8);color:var(--light-gray-70)}' +
    '.ps-msg.is-error{color:hsl(0,72%,72%)}' +
    '.ps-btns{display:flex;gap:10px;flex-wrap:wrap}';

  function injectCss() {
    if (document.getElementById('portal-shows-css')) return;
    var st = document.createElement('style');
    st.id = 'portal-shows-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function renderSectionHtml(project) {
    if (!project || !project.linktreeSlug) return '';
    injectCss();
    return (
      '<section class="client-portal-section ps-section" id="portal-shows">' +
      '<div class="ps-head"><h2>My shows</h2>' +
      '<button type="button" class="btn btn-primary" data-ps-add>Add show</button></div>' +
      '<p class="ps-lead">Shows you add here appear on your Link Tree right away. Private events keep the address hidden until the time you pick.</p>' +
      '<div class="ps-list" data-ps-list><p class="ps-empty">Loading your shows…</p></div>' +
      '<form class="ps-form" data-ps-form hidden novalidate>' +
      '<input type="hidden" name="id">' +
      '<label>Event name<input type="text" name="title" maxlength="80" required placeholder="En La Sierrona"></label>' +
      '<label>Venue<input type="text" name="venue" maxlength="80" placeholder="La Sierrona"></label>' +
      '<div class="ps-two"><label>Date<input type="date" name="date" required></label>' +
      '<label>Starts<input type="time" name="start" required></label></div>' +
      '<label>Doors open (optional)<input type="time" name="doors"></label>' +
      '<label>Address<input type="text" name="address" maxlength="160" placeholder="364 S Lind Ave, Fresno, CA"></label>' +
      '<label class="ps-check"><input type="checkbox" name="isPrivate"> Private event: hide the address until a set time</label>' +
      '<label data-ps-unlock hidden>Show the address on<input type="datetime-local" name="unlockAt"></label>' +
      '<label>Short note (optional)<input type="text" name="note" maxlength="120" placeholder="Free if you follow our page"></label>' +
      '<label>Tickets or info link (optional)<input type="url" name="link" maxlength="300" placeholder="https://"></label>' +
      '<label>Flyer (optional)<input type="file" name="flyer" accept="image/*"></label>' +
      '<img class="ps-flyer-prev" data-ps-flyer-prev alt="" hidden>' +
      '<p class="ps-msg" data-ps-msg role="status"></p>' +
      '<div class="ps-btns"><button type="submit" class="btn btn-primary">Save show</button>' +
      '<button type="button" class="ps-link" data-ps-cancel>Cancel</button></div>' +
      '</form></section>'
    );
  }

  function pacificDay(ms) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
  }

  function whenLabel(s) {
    var d = new Date(s.date + 'T12:00:00');
    var day = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    var t = (s.start || '').split(':');
    var h = Number(t[0]);
    var time = (h % 12 || 12) + ':' + (t[1] || '00') + ' ' + (h < 12 ? 'AM' : 'PM');
    return day + ' · ' + time;
  }

  function unlockLabel(ms) {
    return new Date(ms).toLocaleString('en-US', { timeZone: TZ, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  // <input type=datetime-local> value ↔ epoch ms, in the phone's own time zone.
  function toLocalInput(ms) {
    var d = new Date(ms);
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function resizeToJpeg(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * scale);
        c.height = Math.round(img.naturalHeight * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var out = c.toDataURL('image/jpeg', 0.8);
        if (out.length > MAX_CHARS) out = c.toDataURL('image/jpeg', 0.6);
        if (out.length > MAX_CHARS) reject(new Error('That flyer is too big. Try a smaller picture.'));
        else resolve(out);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("That file isn't a picture we can read.")); };
      img.src = url;
    });
  }

  function mount(root, api) {
    var section = root && root.querySelector('#portal-shows');
    if (!section || typeof api !== 'function') return;
    var list = section.querySelector('[data-ps-list]');
    var form = section.querySelector('[data-ps-form]');
    var msg = section.querySelector('[data-ps-msg]');
    var unlockWrap = section.querySelector('[data-ps-unlock]');
    var flyerPrev = section.querySelector('[data-ps-flyer-prev]');
    var shows = [];
    var pendingFlyer = '';
    var armedDelete = '';

    function setMsg(text, isError) {
      msg.textContent = text || '';
      msg.classList.toggle('is-error', !!isError);
    }

    function renderList() {
      if (!shows.length) {
        list.innerHTML = '<p class="ps-empty">No shows yet. Tap “Add show” to post your next date.</p>';
        return;
      }
      var today = pacificDay(Date.now());
      list.innerHTML = shows.map(function (s) {
        var past = s.date < today;
        var where = s.isPrivate
          ? 'Private · address shows ' + esc(unlockLabel(s.unlockAt))
          : esc(s.venue || s.address || '');
        return (
          '<div class="ps-row' + (past ? ' ps-past' : '') + '">' +
          (s.flyerUrl ? '<img class="ps-thumb" src="' + esc(s.flyerUrl) + '" alt="">' : '<div class="ps-thumb"></div>') +
          '<div class="ps-info"><p class="ps-title">' + esc(s.title) + '</p>' +
          '<p class="ps-meta">' + esc(whenLabel(s)) + '<br>' + where + '</p>' +
          (past ? '<span class="ps-tag">Past: shows in your past-shows row</span>' : '') + '</div>' +
          '<div class="ps-actions"><button type="button" class="ps-link" data-ps-edit="' + esc(s.id) + '">Edit</button>' +
          '<button type="button" class="ps-link is-danger" data-ps-del="' + esc(s.id) + '">' + (armedDelete === s.id ? 'Tap again' : 'Delete') + '</button></div>' +
          '</div>'
        );
      }).join('');
    }

    async function load() {
      try {
        shows = (await api('listShows')).shows || [];
        renderList();
      } catch (e) {
        list.innerHTML = '<p class="ps-empty">' + esc(e.message) + '</p>';
      }
    }

    function openForm(s) {
      s = s || {};
      form.reset();
      pendingFlyer = '';
      setMsg('');
      form.elements.id.value = s.id || '';
      ['title', 'venue', 'date', 'start', 'doors', 'address', 'note', 'link'].forEach(function (k) {
        form.elements[k].value = s[k] || '';
      });
      form.elements.isPrivate.checked = !!s.isPrivate;
      form.elements.unlockAt.value = s.unlockAt ? toLocalInput(s.unlockAt) : '';
      unlockWrap.hidden = !s.isPrivate;
      flyerPrev.hidden = !s.flyerUrl;
      if (s.flyerUrl) flyerPrev.src = s.flyerUrl;
      form.hidden = false;
      form.elements.title.focus();
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function defaultUnlock() {
      var date = form.elements.date.value;
      if (!date || form.elements.unlockAt.value) return;
      form.elements.unlockAt.value = date + 'T09:00';
    }

    section.addEventListener('click', async function (e) {
      var t = e.target.closest('button');
      if (!t) return;
      if (t.hasAttribute('data-ps-add')) { openForm(null); return; }
      if (t.hasAttribute('data-ps-cancel')) { form.hidden = true; return; }
      var editId = t.getAttribute('data-ps-edit');
      if (editId) { openForm(shows.find(function (s) { return s.id === editId; })); return; }
      var delId = t.getAttribute('data-ps-del');
      if (delId) {
        // portal.html has no CwrUI: a second tap confirms.
        if (armedDelete !== delId) { armedDelete = delId; renderList(); return; }
        armedDelete = '';
        t.disabled = true;
        try {
          await api('deleteShow', { id: delId });
          shows = shows.filter(function (s) { return s.id !== delId; });
        } catch (err) {
          setMsg(err.message, true);
        }
        renderList();
      }
    });

    form.elements.isPrivate.addEventListener('change', function () {
      unlockWrap.hidden = !form.elements.isPrivate.checked;
      if (form.elements.isPrivate.checked) defaultUnlock();
    });
    form.elements.date.addEventListener('change', function () {
      if (form.elements.isPrivate.checked) defaultUnlock();
    });
    form.elements.flyer.addEventListener('change', async function () {
      var file = form.elements.flyer.files && form.elements.flyer.files[0];
      pendingFlyer = '';
      if (!file) return;
      setMsg('Getting the flyer ready…');
      try {
        pendingFlyer = await resizeToJpeg(file);
        flyerPrev.src = pendingFlyer;
        flyerPrev.hidden = false;
        setMsg('');
      } catch (err) {
        form.elements.flyer.value = '';
        setMsg(err.message, true);
      }
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var el = form.elements;
      var show = {
        id: el.id.value,
        title: el.title.value,
        venue: el.venue.value,
        date: el.date.value,
        start: el.start.value,
        doors: el.doors.value,
        address: el.address.value,
        isPrivate: el.isPrivate.checked,
        unlockAt: el.isPrivate.checked && el.unlockAt.value ? new Date(el.unlockAt.value).getTime() : null,
        note: el.note.value,
        link: el.link.value
      };
      var btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      setMsg('Saving…');
      try {
        var res = await api('saveShow', pendingFlyer ? { show: show, flyer: pendingFlyer } : { show: show });
        var saved = res.show;
        var i = shows.findIndex(function (s) { return s.id === saved.id; });
        if (i >= 0) shows[i] = saved; else shows.push(saved);
        shows.sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); });
        form.hidden = true;
        renderList();
        if (saved.address && saved.lat == null && !saved.isPrivate) {
          setMsg('');
          list.insertAdjacentHTML('afterbegin', '<p class="ps-msg">Saved. We couldn’t find that address on the map, so your page shows the address and directions without a map.</p>');
        }
      } catch (err) {
        setMsg(err.message, true);
      } finally {
        btn.disabled = false;
      }
    });

    load();
  }

  window.PortalShows = { renderSectionHtml: renderSectionHtml, mount: mount };
})();
