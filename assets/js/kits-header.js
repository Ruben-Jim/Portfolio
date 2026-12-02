/* Kit store header: gold edge + shadow once the page is scrolled (like the home navbar). */
(function () {
  var header = document.querySelector('[data-kh]');
  if (!header) return;
  var on = false;
  function update() {
    var next = window.scrollY > 8;
    if (next !== on) { on = next; header.classList.toggle('is-scrolled', on); }
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();
