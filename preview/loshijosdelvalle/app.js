/* Los Hijos Del Valle preview: language switch, share, flyer lightbox, and the
   "next show" demo (Public / Private location) switched from the CWR preview bar. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ── Language (Spanish in the markup, English in data-en) ──
  var LKEY = 'lhv-lang';
  function setLang(lang) {
    document.documentElement.lang = lang;
    $$('[data-en]').forEach(function (el) {
      if (!el.hasAttribute('data-es')) el.setAttribute('data-es', el.textContent);
      el.textContent = lang === 'en' ? el.getAttribute('data-en') : el.getAttribute('data-es');
    });
    $$('[data-en-ph]').forEach(function (el) {
      if (!el.hasAttribute('data-es-ph')) el.setAttribute('data-es-ph', el.placeholder);
      el.placeholder = lang === 'en' ? el.getAttribute('data-en-ph') : el.getAttribute('data-es-ph');
    });
    $$('.lang button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-lang') === lang); });
    try { localStorage.setItem(LKEY, lang); } catch (e) {}
    document.dispatchEvent(new CustomEvent('lhv-lang', { detail: lang }));
  }
  $$('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); }); });
  var saved = 'es';
  try { saved = localStorage.getItem(LKEY) || 'es'; } catch (e) {}
  if (saved === 'en') setLang('en');
  window.LHV = { lang: function () { return document.documentElement.lang; } };

  // ── Share ──
  var share = $('#share');
  if (share) share.addEventListener('click', function () {
    var data = { title: 'Los Hijos Del Valle', url: location.origin + '/' };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    try { navigator.clipboard.writeText(data.url); share.style.color = '#5bd68a'; setTimeout(function () { share.style.color = ''; }, 1200); } catch (e) {}
  });

  // ── Lightbox ──
  var lb = $('#lb');
  if (lb) {
    // Delegated, so flyers added later (live shows) open too.
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-zoom]');
      if (b && b.getAttribute('data-zoom')) { $('img', lb).src = b.getAttribute('data-zoom'); lb.classList.add('on'); }
    });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.tagName === 'BUTTON') lb.classList.remove('on'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('on'); });
  }

  // ── Live videos: play YouTube in place ──
  var player = $('#player');
  if (player) {
    var embed = function (id) {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
      f.title = 'Los Hijos Del Valle en vivo';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      player.innerHTML = ''; player.appendChild(f);
    };
    $('.poster', player).addEventListener('click', function () { embed(player.getAttribute('data-vid')); });
    $$('.vthumb').forEach(function (t) {
      t.addEventListener('click', function () {
        $$('.vthumb').forEach(function (x) { x.classList.toggle('on', x === t); });
        player.setAttribute('data-vid', t.getAttribute('data-vid'));
        embed(t.getAttribute('data-vid'));
        player.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  // ── Next show demo ──
  if (!$('#next')) return;
  var VENUE = [36.7398, -119.7116];         // 364 S Lind Ave, Fresno
  var SAMPLE_PRIVATE = [36.6905, -119.7030]; // example rancho spot, south-east Fresno
  var FRESNO = [36.7378, -119.7871];
  var REVEAL_SECS = 30, SHOW_REVEALED_SECS = 9;
  var timer = null, map = null, marker = null;

  var pinIcon = window.L && L.divIcon({
    className: 'pin', iconSize: [0, 0],
    html: '<div><svg width="34" height="34" viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z" fill="#d9ae55" stroke="#1a1306" stroke-width="1.2"/><circle cx="12" cy="9" r="2.6" fill="#1a1306"/></svg></div>'
  });
  if (window.L) {
    map = L.map('map', { zoomControl: false, attributionControl: true, scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
  }
  function placePin(latlng, zoom) {
    if (!map) return;
    if (marker) { map.removeLayer(marker); marker = null; }
    map.setView(latlng, zoom, { animate: false });
    if (latlng) marker = L.marker(latlng, { icon: pinIcon }).addTo(map);
  }

  var pad = function (n) { return String(n).padStart(2, '0'); };
  function paint(secs) {
    $('#cdD').textContent = Math.floor(secs / 86400);
    $('#cdH').textContent = pad(Math.floor(secs % 86400 / 3600));
    $('#cdM').textContent = pad(Math.floor(secs % 3600 / 60));
    $('#cdS').textContent = pad(secs % 60);
  }
  var dir = $('#dir'), lock = $('#lock'), reveal = $('#reveal');

  function startPublic() {
    var end = Date.now() + ((2 * 24 + 4) * 3600 + 12 * 60 + 36) * 1000; // demo: 2d 04:12:36 to go
    $('#cd').hidden = false;
    lock.classList.add('gone'); reveal.classList.remove('on');
    dir.removeAttribute('aria-disabled');
    dir.href = 'https://www.google.com/maps/dir/?api=1&destination=364+S+Lind+Ave,+Fresno,+CA';
    placePin(VENUE, 15);
    function tick() { paint(Math.max(0, Math.round((end - Date.now()) / 1000))); }
    tick(); timer = setInterval(tick, 1000);
  }
  function startPrivate() {
    var left = REVEAL_SECS;
    if (marker && map) { map.removeLayer(marker); marker = null; }
    if (map) map.setView(FRESNO, 11, { animate: false });
    $('#cd').hidden = true; // private: the only countdown is the one on the map
    lock.classList.remove('gone'); reveal.classList.remove('on');
    dir.setAttribute('aria-disabled', 'true');
    function tick() {
      $('#lockT').textContent = pad(Math.floor(Math.max(0, left) / 60)) + ':' + pad(Math.max(0, left) % 60);
      if (left === 0) {
        lock.classList.add('gone'); reveal.classList.add('on');
        dir.removeAttribute('aria-disabled');
        dir.href = 'https://www.google.com/maps/dir/?api=1&destination=' + SAMPLE_PRIVATE.join(',');
        placePin(SAMPLE_PRIVATE, 14);
      }
      if (left <= -SHOW_REVEALED_SECS) { clearInterval(timer); startPrivate(); return; } // loop the demo
      left--;
    }
    tick(); timer = setInterval(tick, 1000);
  }
  function setMode(m) {
    clearInterval(timer);
    $$('[data-show]').forEach(function (el) { el.hidden = el.getAttribute('data-show') !== m; });
    $$('[data-mode]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-mode') === m); b.setAttribute('aria-pressed', b.getAttribute('data-mode') === m); });
    if (map) setTimeout(function () { map.invalidateSize(); }, 0);
    if (m === 'public') startPublic(); else startPrivate();
  }

  // The demo switch lives in the CWR preview bar; if the bar was closed, the map one shows inside the card.
  var bar = $('.cwr-pbar');
  if (bar) {
    var seg = document.createElement('div');
    seg.className = 'lhv-seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Show location demo');
    seg.innerHTML = '<button type="button" data-mode="public" class="on">Public</button><button type="button" data-mode="private">Private</button>';
    var row = $('.cwr-pbar-top', bar);
    row.insertBefore(seg, $('.cwr-pbar-cta', row));
    bar.addEventListener('click', function (e) { if (e.target.closest('.cwr-pbar-x')) $('#modeInline').classList.add('on'); });
  } else {
    $('#modeInline').classList.add('on');
  }
  $$('[data-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      setMode(b.getAttribute('data-mode'));
      if (b.closest('.cwr-pbar')) $('#next').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  var remind = $('#remind');
  remind.addEventListener('click', function () {
    var span = $('span', remind);
    var en = document.documentElement.lang === 'en';
    if (!span.hasAttribute('data-es')) span.setAttribute('data-es', span.textContent);
    span.textContent = en ? 'Reminder set ✓' : 'Te avisamos ✓';
    setTimeout(function () {
      span.textContent = document.documentElement.lang === 'en' ? span.getAttribute('data-en') : span.getAttribute('data-es');
    }, 2200);
  });

  setMode('public');

  // ── Live shows ──
  // The band's own shows (portal "My shows", or this preview's /shows/ demo)
  // replace the example card. With none saved, the demo above stays as is.
  function tx(es, en) { return document.documentElement.lang === 'en' ? en : es; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function whenText(s) {
    var d = new Date(s.date + 'T12:00:00');
    var loc = tx('es-MX', 'en-US');
    var day = d.toLocaleDateString(loc, { weekday: 'short', month: 'short', day: 'numeric' });
    var hm = s.start.split(':'), h = Number(hm[0]);
    var time = (h % 12 || 12) + ':' + hm[1] + ' ' + (h < 12 ? 'AM' : 'PM');
    var doors = '';
    if (s.doors) { var dh = Number(s.doors.split(':')[0]); doors = ' · ' + tx('Puertas ', 'Doors ') + (dh % 12 || 12) + ':' + s.doors.split(':')[1] + ' ' + (dh < 12 ? 'AM' : 'PM'); }
    return day + ' · ' + time + doors;
  }
  function span(secs) {
    var d = Math.floor(secs / 86400);
    var hms = pad(Math.floor(secs % 86400 / 3600)) + ':' + pad(Math.floor(secs % 3600 / 60)) + ':' + pad(secs % 60);
    return d ? d + 'd ' + hms : hms;
  }

  var live = null;
  function renderLive() {
    var s = live.show;
    clearInterval(timer);
    var ex = $('.example', $('#next'));
    if (ex) {
      if (live.demo) { $('span', ex).removeAttribute('data-en'); $('span', ex).removeAttribute('data-es'); }
      if (live.demo) $('span', ex).textContent = tx('Vista previa: este show lo agregaste tú, solo se ve en este teléfono', 'Preview: you added this show, only this phone sees it');
      else ex.remove();
    }
    var inline = $('#modeInline'); if (inline) inline.remove();
    $$('.lhv-seg').forEach(function (el) { el.remove(); });

    var pub = $('[data-show="public"]'), priv = $('[data-show="private"]');
    pub.hidden = false; priv.hidden = true;
    var fly = $('.past', pub);
    if (s.flyerUrl) { fly.hidden = false; fly.setAttribute('data-zoom', s.flyerUrl); $('img', fly).src = s.flyerUrl; $('img', fly).alt = 'Flyer ' + s.title; }
    else fly.hidden = true;
    fly.parentNode.classList.toggle('no-flyer', !s.flyerUrl);
    var kind = $('.show-kind', pub); kind.textContent = s.venue || ''; kind.hidden = !s.venue; kind.removeAttribute('data-en');
    var name = $('.show-name', pub); name.textContent = s.title;
    var when = $('.show-when', pub); when.removeAttribute('data-en'); when.removeAttribute('data-es'); when.textContent = whenText(s);
    var where = $('.show-where', pub);
    where.textContent = s.locked || (s.isPrivate && !s.address) ? tx('Ubicación privada · dirección el día del evento', 'Private location · address on the day') : (s.address || '');
    var chips = $('.chips', pub);
    chips.innerHTML = (s.note ? '<span class="chip">' + esc(s.note) + '</span>' : '') +
      (s.link ? '<a class="chip" href="' + esc(s.link) + '" target="_blank" rel="noopener">' + esc(tx('Boletos / info', 'Tickets / info')) + '</a>' : '');
    chips.hidden = !chips.innerHTML;
    var guests = $('.guests', pub); if (guests) guests.hidden = true;
    reveal.classList.remove('on');

    var mapbox = $('.mapbox');
    if (s.locked) {
      $('#cd').hidden = true;
      mapbox.hidden = false;
      lock.classList.remove('gone');
      if (marker && map) { map.removeLayer(marker); marker = null; }
      if (map) map.setView(FRESNO, 11, { animate: false });
      dir.setAttribute('aria-disabled', 'true');
      dir.removeAttribute('href');
      var tick = function () {
        var left = Math.max(0, Math.round((Number(s.unlockAt) - Date.now()) / 1000));
        $('#lockT').textContent = span(left);
        // The server decides when it unlocks. A phone clock that runs fast would
        // otherwise ask every second, so ask at most every 15 s.
        if (left === 0 && Date.now() - lastRefresh > 15000) { clearInterval(timer); setTimeout(refresh, 1500); }
      };
      tick(); timer = setInterval(tick, 1000);
      return;
    }
    lock.classList.add('gone');
    var hasPin = s.lat != null && s.lng != null;
    mapbox.hidden = !hasPin;
    if (hasPin) { placePin([Number(s.lat), Number(s.lng)], 15); if (map) setTimeout(function () { map.invalidateSize(); }, 0); }
    if (s.mapsUrl) { dir.hidden = false; dir.removeAttribute('aria-disabled'); dir.href = s.mapsUrl; } else dir.hidden = true;
    $('#cd').hidden = false;
    var tickStart = function () { paint(Math.max(0, Math.round((Number(s.startMs) - Date.now()) / 1000))); };
    tickStart(); timer = setInterval(tickStart, 1000);
  }

  function addPast(list) {
    var rail = $('.rail');
    if (!rail) return;
    $$('[data-live-past]', rail).forEach(function (el) { el.remove(); });
    list.slice().reverse().forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'past';
      b.setAttribute('data-live-past', '');
      var img = s.flyerUrl || '/img/portrait.jpg';
      b.setAttribute('data-zoom', img);
      var d = new Date(s.date + 'T12:00:00').toLocaleDateString(tx('es-MX', 'en-US'), { month: 'short', day: 'numeric' });
      b.innerHTML = '<img src="' + esc(img) + '" alt="' + esc(s.title) + '" loading="lazy"><b>' + esc(s.title) + '</b><span>' + esc(d + (s.venue ? ' · ' + s.venue : '')) + '</span>';
      rail.insertBefore(b, rail.firstChild);
    });
  }

  var lastRefresh = 0;
  function refresh() {
    if (!window.LhvShows) return;
    lastRefresh = Date.now();
    window.LhvShows.load(document.body.getAttribute('data-shows-slug')).then(function (v) {
      if (v.past.length) { live = live || {}; live.past = v.past; addPast(v.past); }
      if (v.upcoming.length) { live = { show: v.upcoming[0], demo: !!v.demo, past: v.past }; renderLive(); }
    });
  }
  document.addEventListener('lhv-lang', function () { if (live && live.show) renderLive(); if (live && live.past) addPast(live.past); });
  refresh();
})();
