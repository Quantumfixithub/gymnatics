/* Public website behaviour. Vanilla JS, no inline scripts (strict CSP). Everything works without it; this only adds polish. */
(function () {
  'use strict';

  // Mobile menu
  var btn = document.getElementById('site-toggle'), nav = document.getElementById('site-nav');
  if (btn && nav) {
    var set = function (open) { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); };
    btn.addEventListener('click', function () { set(!nav.classList.contains('open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); } });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) { set(false); } });
    document.addEventListener('click', function (e) { if (nav.classList.contains('open') && !nav.contains(e.target) && !btn.contains(e.target)) { set(false); } });
  }

  // FAQ accordion: opening one closes the others
  document.querySelectorAll('[data-accordion]').forEach(function (box) {
    box.addEventListener('toggle', function (e) {
      if (!e.target.open) { return; }
      box.querySelectorAll('details[open]').forEach(function (d) { if (d !== e.target) { d.open = false; } });
    }, true);
  });

  // Show/hide password (any field wrapped in .pw-wrap): the button text and aria state always match what is shown
  document.querySelectorAll('.pw-wrap').forEach(function (w) {
    var input = w.querySelector('input'), b = w.querySelector('.pw-toggle');
    if (!input || !b) { return; }
    b.hidden = false;
    b.addEventListener('click', function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.textContent = show ? 'Hide' : 'Show';
      b.setAttribute('aria-pressed', show ? 'true' : 'false');
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
  });

  // Gentle reveal: only blocks that start below the fold get it (nothing visible is ever hidden first), never with reduced motion.
  // A plain scroll check (not IntersectionObserver) so jumping down the page, anchors or the End key can never leave a block invisible.
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var pending = [], vh = window.innerHeight || 800;
    document.querySelectorAll('[data-reveal]').forEach(function (el) {
      if (el.getBoundingClientRect().top > vh) { el.classList.add('reveal'); pending.push(el); }
    });
    var queued = false;
    var check = function () {
      queued = false;
      var limit = (window.innerHeight || 800) * 0.92;
      pending = pending.filter(function (el) {
        if (el.getBoundingClientRect().top < limit) { el.classList.add('in'); return false; }
        return true;
      });
      if (!pending.length) { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); }
    };
    var onScroll = function () { if (!queued) { queued = true; window.requestAnimationFrame(check); } };
    if (pending.length) { window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll); }
  }
})();

/* ---- Premium layer (v3): all optional polish; the site works fully without it ---- */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('.site-h'), bar = document.getElementById('sp'), top = document.getElementById('to-top');
  var ticking = false;
  var onScroll = function () {
    if (ticking) { return; } ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      var y = window.pageYOffset || 0, h = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (header) { header.classList.toggle('scrolled', y > 24); }
      if (bar) { bar.style.transform = 'scaleX(' + Math.min(1, y / h) + ')'; }
      if (top) { top.hidden = y < 700; }
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (top) { top.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }); }

  // Count-up numbers (the real number is already in the page text for anyone without JavaScript)
  var counters = [].slice.call(document.querySelectorAll('[data-count]'));
  var run = function (el) {
    var end = parseFloat(el.getAttribute('data-count')), pre = el.getAttribute('data-pre') || '', suf = el.getAttribute('data-suf') || '', t0 = null, dur = 1600;
    if (!isFinite(end)) { return; }
    var step = function (t) {
      if (t0 === null) { t0 = t; }
      var p = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      el.textContent = pre + v.toLocaleString('en-US') + suf;
      if (p < 1) { window.requestAnimationFrame(step); }
    };
    window.requestAnimationFrame(step);
  };
  if (counters.length && !reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { run(x.target); io.unobserve(x.target); } }); }, { threshold: 0.4 });
    counters.forEach(function (c) { io.observe(c); });
  }

  // Hero video: muted, inline and looping. Browser/OS autoplay policies remain authoritative.
  var vid = document.getElementById('hero-video');
  if (vid) {
    var saver = navigator.connection && navigator.connection.saveData;
    if (reduce || saver) {
      vid.remove();
    } else {
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      var p = vid.play();
      if (p && p.catch) { p.catch(function () { /* Keep the poster visible if autoplay is blocked. */ }); }
    }
  }

  // Touch-friendly testimonial carousel with keyboard and button navigation.
  document.querySelectorAll('[data-testimonial-slider]').forEach(function (slider) {
    var track = slider.querySelector('.testimonial-track');
    var prev = slider.querySelector('[data-slide-prev]');
    var next = slider.querySelector('[data-slide-next]');
    if (!track) { return; }
    var step = function () {
      var card = track.querySelector('.testimonial-slide');
      return card ? card.getBoundingClientRect().width + parseFloat(window.getComputedStyle(track).columnGap || 0) : track.clientWidth;
    };
    if (prev) { prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }); }); }
    if (next) { next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }); }); }
  });

  // BMI calculator (nothing is sent anywhere)
  document.querySelectorAll('[data-bmi]').forEach(function (f) {
    var out = f.querySelector('[data-bmi-out]'), go = f.querySelector('[data-bmi-go]'), hI = f.querySelectorAll('input')[0], wI = f.querySelectorAll('input')[1];
    var calc = function () {
      var h = parseFloat(hI.value) / 100, w = parseFloat(wI.value);
      if (!(h >= 1 && h <= 2.5) || !(w >= 25 && w <= 300)) { out.textContent = 'Please enter a height between 100 and 250 cm and a weight between 25 and 300 kg.'; return; }
      var b = w / (h * h), c = b < 18.5 ? 'below the usual range' : b < 25 ? 'in the usual range' : b < 30 ? 'above the usual range' : 'well above the usual range';
      out.textContent = 'Your BMI is ' + b.toFixed(1) + ' (' + c + '). A trainer can help you choose a sensible plan.';
    };
    go.addEventListener('click', calc);
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); calc(); } });
  });
})();

/* ---- Linked media that fails to load: fall back quietly (uploads and artwork always win over a broken link) ---- */
document.addEventListener('error', function (e) {
  var t = e.target;
  if (!t || !t.tagName) { return; }
  if (t.tagName === 'IMG' && t.getAttribute('data-art') && t.src !== t.getAttribute('data-art')) { t.classList.remove('ph-bg'); t.classList.add('ph-art'); t.src = t.getAttribute('data-art'); t.removeAttribute('data-art'); }
  else if (t.tagName === 'IMG' && t.classList.contains('hero-bg')) { t.hidden = true; }
  else if (t.tagName === 'SOURCE' && t.parentNode && t.parentNode.id === 'hero-video') { var v = t.parentNode; v.remove(); }
}, true);
