/* App shell behaviour. No inline scripts anywhere (strict CSP). Exposes window.GMS for page scripts. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var meta = function (n) { var m = document.querySelector('meta[name="' + n + '"]'); return m ? m.content : ''; };
  var csrf = meta('csrf-token'), base = meta('base-url');
  var GMS = window.GMS = {};

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) { n.className = cls; } if (text !== undefined) { n.textContent = text; } return n; }

  /* ---------- toast ---------- */
  GMS.toast = function (msg, type, ms) {
    var box = $('#toasts');
    if (!box) { return; }
    var t = el('div', 'toast ' + (type || ''), msg);
    t.setAttribute('role', type === 'bad' ? 'alert' : 'status');
    t.addEventListener('click', function () { t.remove(); });
    box.appendChild(t);
    setTimeout(function () { t.remove(); }, ms || 4500);
  };
  var flash = $('#gms-flash');
  if (flash) { GMS.toast(flash.getAttribute('data-msg'), flash.getAttribute('data-type')); }
  $$('[data-toast]').forEach(function (b) {
    b.addEventListener('click', function () { var p = b.getAttribute('data-toast').split('|'); GMS.toast(p[1] || p[0], p[1] ? p[0] : ''); });
  });

  /* ---------- JSON API helper (adds CSRF header, handles 401) ---------- */
  GMS.api = function (url, opts) {
    opts = opts || {};
    var headers = { 'Accept': 'application/json', 'X-CSRF-Token': csrf };
    var init = { method: opts.method || 'GET', headers: headers, credentials: 'same-origin' };
    if (opts.body !== undefined) { headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    return fetch(url, init).then(function (r) {
      if (r.status === 401) { window.location.href = base + '/login.php'; throw new Error('Signed out'); }
      return r.json().catch(function () { return { ok: false, error: 'Unexpected server response.' }; }).then(function (j) {
        if (!r.ok || j.ok === false) { var e = new Error(j.error || j.message || 'Request failed.'); e.status = r.status; e.data = j; throw e; }   // keep the server's full answer for screens that show refusals
        return j;
      });
    });
  };

  /* ---------- sidebar (phones/tablets) ---------- */
  var toggle = $('[data-nav-toggle]');
  function setNav(open) {
    document.body.classList.toggle('nav-open', open);
    if (toggle) { toggle.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  }
  if (toggle) { toggle.addEventListener('click', function () { setNav(!document.body.classList.contains('nav-open')); }); }
  $$('[data-nav-close]').forEach(function (n) { n.addEventListener('click', function () { setNav(false); }); });

  /* ---------- dropdowns ---------- */
  function closeDropdowns(except) {
    $$('[data-dropdown]').forEach(function (d) {
      if (d === except) { return; }
      var m = $('.dd-menu', d), t = $('[data-dropdown-toggle]', d);
      if (m) { m.hidden = true; } if (t) { t.setAttribute('aria-expanded', 'false'); }
    });
  }
  $$('[data-dropdown]').forEach(function (d) {
    var t = $('[data-dropdown-toggle]', d), m = $('.dd-menu', d);
    t.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = m.hidden;
      closeDropdowns(d);
      m.hidden = !open;
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('[data-dropdown]')) { closeDropdowns(); } });

  /* ---------- modal helpers ---------- */
  var lastFocus = null;
  function trap(box, e) {
    var f = $$('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])', box).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
    if (e.key !== 'Tab' || !f.length) { return; }
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  GMS.confirm = function (o) {
    o = o || {};
    return new Promise(function (resolve) {
      lastFocus = document.activeElement;
      var ov = el('div', 'modal-ov'), box = el('div', 'modal');
      box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'cf-t');
      var h = el('h3', '', o.title || 'Are you sure?'); h.id = 'cf-t';
      var p = el('p', 'mu', o.message || '');
      var row = el('div', 'form-actions');
      var no = el('button', 'btn s', o.cancelText || 'Cancel'), yes = el('button', 'btn' + (o.danger ? ' d' : ''), o.confirmText || 'Confirm');
      no.type = yes.type = 'button';
      row.appendChild(no); row.appendChild(yes); box.appendChild(h); box.appendChild(p); box.appendChild(row); ov.appendChild(box); document.body.appendChild(ov);
      function done(v) { document.removeEventListener('keydown', key); ov.remove(); if (lastFocus && lastFocus.focus) { lastFocus.focus(); } resolve(v); }
      function key(e) { if (e.key === 'Escape') { done(false); } else { trap(box, e); } }
      document.addEventListener('keydown', key);
      no.addEventListener('click', function () { done(false); }); yes.addEventListener('click', function () { done(true); });
      ov.addEventListener('click', function (e) { if (e.target === ov) { done(false); } });
      (o.danger ? no : yes).focus();
    });
  };
  /* static modals: <button data-open-modal="id"> ... <div class="modal-ov" id="id" hidden> */
  $$('[data-open-modal]').forEach(function (b) {
    b.addEventListener('click', function () {
      var m = document.getElementById(b.getAttribute('data-open-modal')); if (!m) { return; }
      lastFocus = b; m.hidden = false; var f = $('input,select,textarea,button', m); if (f) { f.focus(); }
    });
  });
  function closeModal(m) { m.hidden = true; if (lastFocus && lastFocus.focus) { lastFocus.focus(); } }
  $$('.modal-ov[id]').forEach(function (m) {
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-close-modal]')) { closeModal(m); } });
    m.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeModal(m); } else { trap(m, e); } });
  });
  $$('[data-confirm-demo]').forEach(function (b) {
    b.addEventListener('click', function () {
      GMS.confirm({ title: 'Delete this record?', message: 'This is only a demonstration. Nothing will be deleted.', confirmText: 'Delete', danger: true })
        .then(function (ok) { GMS.toast(ok ? 'Confirmed' : 'Cancelled', ok ? 'ok' : 'warn'); });
    });
  });

  /* ---------- forms: confirm dialogs + double-submit protection ---------- */
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.hasAttribute('data-confirm') && !f._confirmed) {
      e.preventDefault();
      var sub = e.submitter;
      GMS.confirm({ title: f.getAttribute('data-confirm-title') || 'Please confirm', message: f.getAttribute('data-confirm'), confirmText: f.getAttribute('data-confirm-ok') || 'Confirm', danger: f.hasAttribute('data-danger') })
        .then(function (ok) { if (ok) { f._confirmed = true; if (f.requestSubmit) { f.requestSubmit(sub || undefined); } else { f.submit(); } } });
    }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (e.defaultPrevented || f.hasAttribute('data-no-lock')) { return; }
    setTimeout(function () {
      $$('button[type=submit],button:not([type])', f).forEach(function (b) { b.disabled = true; b.classList.add('is-loading'); });
    }, 0);
  });
  window.addEventListener('pageshow', function () { $$('button.is-loading').forEach(function (b) { b.disabled = false; b.classList.remove('is-loading'); }); });

  /* ---------- notification bell (real data from api/notifications.php) ---------- */
  var dot = $('#notif-dot'), list = $('#notif-list');
  function ago(iso) {
    var s = Math.max(0, (Date.now() - new Date(iso.replace(' ', 'T')).getTime()) / 1000);
    if (s < 60) { return 'just now'; } if (s < 3600) { return Math.floor(s / 60) + ' min ago'; }
    if (s < 86400) { return Math.floor(s / 3600) + ' h ago'; } return Math.floor(s / 86400) + ' d ago';
  }
  function renderNotifs(d) {
    if (dot) { dot.hidden = !d.unread; dot.textContent = d.unread > 99 ? '99+' : d.unread; }
    if (!list) { return; }
    list.textContent = '';
    if (!d.items.length) { list.appendChild(el('div', 'n-item mu', 'No notifications yet.')); return; }
    d.items.forEach(function (n) {
      var row = el('div', 'n-item' + (n.is_read ? '' : ' unread'));
      row.appendChild(el('b', '', n.title));
      if (n.body) { row.appendChild(el('span', '', n.body)); }
      row.appendChild(el('small', '', ago(n.created_at)));
      list.appendChild(row);
    });
  }
  function loadNotifs() {
    if (!dot) { return; }
    GMS.api(base + '/api/notifications.php').then(renderNotifs).catch(function () {
      if (list) { list.textContent = ''; list.appendChild(el('div', 'n-item mu', 'Could not load notifications.')); }
    });
  }
  var readAll = $('#notif-readall');
  if (readAll) {
    readAll.addEventListener('click', function () {
      GMS.api(base + '/api/notifications.php', { method: 'POST', body: { action: 'read_all' } }).then(renderNotifs).catch(function (e) { GMS.toast(e.message, 'bad'); });
    });
  }
  if (dot) { loadNotifs(); setInterval(function () { if (document.visibilityState === 'visible') { loadNotifs(); } }, 60000); }

  /* Scheduled work without cron: when the server says something is due, ask for it AFTER the page has loaded, in a separate quiet request. */
  if (document.querySelector('meta[name="sched"]')) {
    window.addEventListener('load', function () { setTimeout(function () { GMS.api(base + '/api/tick.php', { method: 'POST', body: {} }).catch(function () { /* never bother the person */ }); }, 2500); });
  }
})();
