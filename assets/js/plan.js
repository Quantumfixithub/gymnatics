/* Live "what members will pay" preview on the plan form. Display only: the server recalculates everything on save. */
(function () {
  'use strict';
  var price = document.getElementById('price'), reg = document.getElementById('registration_fee'), disc = document.getElementById('discount_percent'), out = document.getElementById('preview');
  if (!price || !out) { return; }
  var sym = out.getAttribute('data-symbol') || '';
  function kobo(s) {
    s = String(s).replace(/[,\s₦]/g, '');
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(s)) { return null; }
    var p = s.split('.');
    return parseInt(p[0], 10) * 100 + parseInt(((p[1] || '') + '00').slice(0, 2), 10);
  }
  function bps(s) {
    s = String(s || '0').replace(/[%\s]/g, '');
    if (!/^\d{1,3}(\.\d{1,2})?$/.test(s)) { return null; }
    var p = s.split('.'), v = parseInt(p[0], 10) * 100 + parseInt(((p[1] || '') + '00').slice(0, 2), 10);
    return v <= 10000 ? v : null;
  }
  function fmt(k) { return sym + Math.floor(k / 100).toLocaleString('en-US') + '.' + String(k % 100).padStart(2, '0'); }
  function update() {
    var p = kobo(price.value), d = bps(disc.value), r = kobo(reg.value || '0');
    if (p === null || p < 1) { out.textContent = 'Enter a price to see what members will pay.'; return; }
    if (d === null || d >= 10000) { out.textContent = 'Enter a discount from 0 to 99.99%.'; return; }
    var off = Math.floor((p * d + 5000) / 10000), pay = p - off;
    out.textContent = 'Members pay ' + fmt(pay) + (off ? ' (' + fmt(off) + ' discount off ' + fmt(p) + ')' : '') + (r ? ', plus a one-time registration fee of ' + fmt(r) : '') + '.';
  }
  [price, reg, disc].forEach(function (i) { if (i) { i.addEventListener('input', update); } });
  update();
})();
