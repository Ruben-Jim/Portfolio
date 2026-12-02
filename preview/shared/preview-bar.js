/* CodeWithRuben preview bar.
   Each preview page sets <body data-preview-client="Business Name">.
   The bar says who the preview is for and links to the booking page.
   Dismissing it hides it for this browser tab only (sessionStorage). */
(function () {
  // ── Open tracking: tells Ruben (admin push + Prospects card) when a prospect
  // opens their preview at https://<slug>.rubenjimenez.dev. functions/preview-opens.js
  // counts registered slugs only. Skipped in Ruben's own browsers: admin sign-in
  // (prospects.js) or opening any preview with ?me=1 sets the cwr_preview_self
  // cookie for every *.rubenjimenez.dev subdomain.
  (function track() {
    var SELF = 'cwr_preview_self';
    try {
      if (/[?&]me=1(&|$)/.test(location.search)) {
        document.cookie = SELF + '=1; domain=.rubenjimenez.dev; path=/; max-age=31536000; secure; samesite=lax';
      }
      if (new RegExp('(^|; )' + SELF + '=1').test(document.cookie)) return;
    } catch (e) { /* cookies blocked: still count it */ }
    var host = location.hostname.match(/^([a-z0-9-]+)\.rubenjimenez\.dev$/);
    if (!host || host[1] === 'www') return; // not on a preview subdomain (localhost, workers.dev)
    var page = (location.pathname.match(/^\/([a-z]+)\//) || [])[1] || 'home';
    try {
      fetch('https://us-central1-portfolio-2578e.cloudfunctions.net/previewOpen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: host[1], page: page }),
        keepalive: true
      }).catch(function () { /* tracking never breaks the page */ });
    } catch (e) { /* old browsers */ }
  })();

  var KEY = 'cwr-preview-bar-hidden';
  var client = (document.body && document.body.getAttribute('data-preview-client')) || '';
  try { if (sessionStorage.getItem(KEY) === '1') return; } catch (e) { /* storage blocked: show the bar */ }

  var bar = document.createElement('div');
  bar.className = 'cwr-pbar';
  bar.setAttribute('role', 'note');

  var text = document.createElement('span');
  var long = document.createElement('span');
  long.className = 'cwr-pbar-long';
  long.textContent = 'Website preview' + (client ? ' for ' + client : '') + ' · built by ';
  var short = document.createElement('span');
  short.className = 'cwr-pbar-short';
  short.textContent = 'Website preview · ';
  text.appendChild(long);
  text.appendChild(short);
  var brand = document.createElement('b');
  brand.textContent = 'CodeWithRuben';
  text.appendChild(brand);

  var cta = document.createElement('a');
  cta.className = 'cwr-pbar-cta';
  cta.href = 'https://rubenjimenez.dev/schedule';
  var ctaLong = document.createElement('span');
  ctaLong.className = 'cwr-pbar-long';
  ctaLong.textContent = 'Like it? ';
  cta.appendChild(ctaLong);
  cta.appendChild(document.createTextNode('Book a call →'));

  var close = document.createElement('button');
  close.type = 'button';
  close.className = 'cwr-pbar-x';
  close.setAttribute('aria-label', 'Hide preview bar');
  close.textContent = '×';
  close.addEventListener('click', function () {
    bar.remove();
    try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* ignore */ }
  });

  var top = document.createElement('div');
  top.className = 'cwr-pbar-top';
  top.appendChild(text);
  top.appendChild(cta);
  top.appendChild(close);
  bar.appendChild(top);

  // Page tabs: <body data-preview-tabs="Home|/;Friday pickup|/pickup/;Link page|/links/">
  var tabsSpec = document.body.getAttribute('data-preview-tabs') || '';
  if (tabsSpec) {
    var here = location.pathname.replace(/\/?$/, '/');
    var ICONS = {
      home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
      flow: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
      links: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
    };
    var nav = document.createElement('nav');
    nav.className = 'cwr-pbar-tabs';
    nav.setAttribute('aria-label', 'Preview pages');
    tabsSpec.split(';').forEach(function (pair) {
      var bits = pair.split('|');
      if (bits.length !== 2) return;
      var a = document.createElement('a');
      a.href = bits[1];
      var path = bits[1].replace(/\/?$/, '/');
      var icon = path === '/' ? ICONS.home : (path === '/links/' ? ICONS.links : ICONS.flow);
      a.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icon + '</svg>';
      a.appendChild(document.createTextNode(bits[0]));
      if (here === bits[1].replace(/\/?$/, '/')) { a.className = 'on'; a.setAttribute('aria-current', 'page'); }
      nav.appendChild(a);
    });
    bar.appendChild(nav);
  }
  document.body.insertBefore(bar, document.body.firstChild);
})();
