/* Join form: only offer the plans this gender may choose (the server re-checks everything). */
(function () {
  'use strict';
  var g = document.getElementById('gender'), p = document.getElementById('plan');
  if (!g || !p) { return; }
  function apply() {
    var gender = g.value, firstVisible = null;
    Array.prototype.forEach.call(p.options, function (o) {
      if (!o.value) { return; }
      var ok = !gender || o.getAttribute('data-for') === 'any' || o.getAttribute('data-for') === gender;
      o.hidden = !ok; o.disabled = !ok;
      if (ok && !firstVisible) { firstVisible = o; }
    });
    if (p.selectedOptions[0] && p.selectedOptions[0].disabled) { p.value = ''; }
  }
  g.addEventListener('change', apply); apply();
})();

/* Keep the Submit button disabled for the first moments (anti-bot minimum fill time) so nobody taps it too early
   and loses their chosen photo. The server enforces the same rule; this just prevents the surprise. */
(function () {
  'use strict';
  var form = document.querySelector('form[data-wait]');
  if (!form) { return; }
  var wait = parseFloat(form.getAttribute('data-wait') || '0'), btn = form.querySelector('button[type=submit]');
  if (!btn || !(wait > 0)) { return; }
  var label = btn.textContent;
  btn.disabled = true; btn.textContent = 'One moment…';
  setTimeout(function () { btn.disabled = false; btn.textContent = label; }, wait * 1000);
})();
