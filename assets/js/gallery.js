/* Photo lightbox for the public gallery. Photos are real links, so without JavaScript they simply open the full image. */
(function () {
  'use strict';
  var dlg = document.getElementById('lightbox');
  var items = Array.prototype.slice.call(document.querySelectorAll('a[data-lightbox]'));
  if (!dlg || !items.length || typeof dlg.showModal !== 'function') { return; }
  var img = document.getElementById('lb-img'), cap = document.getElementById('lb-cap'), idx = 0, opener = null;

  function show(i) {
    idx = (i + items.length) % items.length;
    var a = items[idx], thumb = a.querySelector('img');
    img.src = a.getAttribute('href');
    img.alt = thumb ? thumb.alt : '';
    cap.textContent = a.getAttribute('data-caption') || '';
    dlg.querySelectorAll('[data-lb=prev],[data-lb=next]').forEach(function (b) { b.hidden = items.length < 2; });
  }
  items.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) { return; }
      e.preventDefault(); opener = a; show(i); dlg.showModal(); dlg.querySelector('[data-lb=close]').focus();
    });
  });
  dlg.addEventListener('click', function (e) {
    var b = e.target.closest('[data-lb]');
    if (b) { var k = b.getAttribute('data-lb'); if (k === 'close') { dlg.close(); } else { show(idx + (k === 'next' ? 1 : -1)); } return; }
    if (e.target === dlg) { dlg.close(); }
  });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { show(idx + 1); } else if (e.key === 'ArrowLeft') { show(idx - 1); }
  });
  dlg.addEventListener('close', function () { img.removeAttribute('src'); if (opener) { opener.focus(); } });
})();
