(function () {
  var root = window.DEMO_ROOT || '';
  var admin = !!window.DEMO_ADMIN;
  var isLogin = /(^|\/)login\.html$/.test(location.pathname);

  /* ---- toast ---- */
  var toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'demo-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 3800);
  }

  /* ---- fake the app's background API calls (no PHP here) ---- */
  var realFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (url, init) {
    var u = String(url && url.url || url);
    if (/\.php(\?|$)|\/api\//.test(u) && !/^https?:\/\/(?!localhost)/.test(u)) {
      return Promise.resolve(new Response(JSON.stringify({ ok: true, items: [], unread: 0, count: 0, data: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    }
    return realFetch ? realFetch(url, init) : Promise.reject(new Error('offline'));
  };

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    /* ---- banner ---- */
    if (!admin && !isLogin) {
      var r = document.createElement('div'); r.className = 'demo-ribbon';
      r.innerHTML = '<span><b>Demo</b> &nbsp;Sample website with sample data &mdash; nothing here is saved.</span>' +
        '<a href="' + root + 'admin/index.html">Open the admin panel preview &rarr;</a>';
      document.body.insertBefore(r, document.body.firstChild);
    } else {
      var p = document.createElement('div'); p.className = 'demo-pill';
      p.innerHTML = '<button type="button" aria-label="Hide">&times;</button><b>Demo</b>' + (admin
        ? 'Read-only admin preview with sample data. <a href="' + root + 'index.html">&larr; Public website</a>'
        : 'Sample site. <a href="' + root + 'index.html">&larr; Public website</a>');
      p.querySelector('button').addEventListener('click', function () { p.remove(); });
      document.body.appendChild(p);
    }

    /* ---- links to pages that are not part of the preview ---- */
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href="#demo-unavailable"]');
      if (a) { e.preventDefault(); toast('That page is not included in this static preview. The full PHP system has it.'); }
    });

    /* ---- login page: go straight to the admin preview ---- */
    if (isLogin) {
      var f = document.querySelector('form');
      if (f) {
        var em = f.querySelector('input[name=email]'), pw = f.querySelector('input[name=password]');
        if (em) em.value = 'owner@example.com'; if (pw) pw.value = 'DemoPass12345';
        var note = document.createElement('div'); note.className = 'demo-creds';
        note.innerHTML = '<b>Demo login</b> is pre-filled. Press <b>Sign in</b> to open the admin panel preview (sample data, read-only).';
        f.parentNode.insertBefore(note, f);
      }
    }

    /* ---- forms: never submitted in the static demo ---- */
    document.addEventListener('submit', function (e) {
      var f = e.target;
      if (f.hasAttribute('data-bmi')) return;           // BMI calculator runs in the browser
      e.preventDefault(); e.stopImmediatePropagation();
      if (isLogin && f.querySelector('input[name=password]')) { location.href = root + 'admin/index.html'; return; }
      toast(admin ? 'Demo only: changes are not saved in this preview.' : 'Demo only: this form is not sent in the static preview. In the live system it is saved and the team is notified.');
    }, true);
  });
})();
