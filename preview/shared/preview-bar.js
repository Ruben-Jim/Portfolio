/* CodeWithRuben preview bar.
   Each preview page sets <body data-preview-client="Business Name">.
   The bar says who the preview is for and links to the booking page.
   Dismissing it hides it for this browser tab only (sessionStorage). */
(function () {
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
  short.textContent = 'Preview by ';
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

  bar.appendChild(text);
  bar.appendChild(cta);
  bar.appendChild(close);
  document.body.insertBefore(bar, document.body.firstChild);
})();
