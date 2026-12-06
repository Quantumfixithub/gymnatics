/* System check: the tests that need a BROWSER. They try to open files that must never be reachable and read this page's own security headers. */
(function () {
  'use strict';
  var base = (document.querySelector('meta[name="base-url"]') || {}).content || '', card = document.getElementById('probes'), rows = document.getElementById('probe-rows'), hrows = document.getElementById('header-rows'), summary = document.getElementById('sys-summary');
  if (!card || !rows) { return; }
  var probes = []; try { probes = JSON.parse(card.getAttribute('data-probes')) || []; } catch (e) { }
  var exposed = 0, unsure = 0;
  var MARK = /<\?php|CREATE TABLE|RewriteEngine|Require all denied|db_pass|app_key|DB_PASSWORD|password_hash/i;
  function cell(tr, txt, cls) { var td = document.createElement('td'); td.setAttribute('data-label', 'Result'); var b = document.createElement('span'); b.className = 'badge ' + cls; b.textContent = txt; td.appendChild(b); tr.appendChild(td); return td; }
  function row(p) { var tr = document.createElement('tr'); var a = document.createElement('td'); a.setAttribute('data-label', 'Address'); a.textContent = '/' + p.path; var w = document.createElement('td'); w.setAttribute('data-label', 'What it is'); w.textContent = p.label; tr.appendChild(a); tr.appendChild(w); return tr; }
  rows.textContent = '';
  var jobs = probes.map(function (p) {
    var tr = row(p); rows.appendChild(tr);
    return fetch(base + '/' + p.path, { method: 'GET', redirect: 'manual', cache: 'no-store', credentials: 'omit' }).then(function (r) {
      if (r.type === 'opaqueredirect') { cell(tr, 'Redirected: check by hand', 'expiring'); unsure++; return; }
      if (r.status === 403 || r.status === 404 || r.status === 410 || r.status === 401) { cell(tr, 'Blocked (' + r.status + ')', 'success'); return; }
      return r.text().then(function (body) {
        if (r.status === 200 && (MARK.test(body) || (p.kind === 'nolisting' && /Index of|Parent Directory/i.test(body)))) { cell(tr, 'EXPOSED: the content can be read!', 'bad'); exposed++; }
        else if (r.status === 200 && body.trim() === '' && /config\//.test(p.path)) { cell(tr, 'Reachable but empty (the PHP file runs and shows nothing). Acceptable', 'expiring'); unsure++; }
        else if (r.status === 200) { cell(tr, 'Server answered 200. Open /' + p.path + ' yourself: it must NOT show anything useful', 'expiring'); unsure++; }
        else { cell(tr, 'Unclear answer (' + r.status + '): check by hand', 'expiring'); unsure++; }
      });
    }).catch(function () { cell(tr, 'Could not test (network)', 'expiring'); unsure++; });
  });
  var hj = fetch(location.pathname, { method: 'GET', cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
    hrows.textContent = '';
    var want = [['content-security-policy', function (v) { return /script-src 'self'/.test(v) && !/unsafe-inline|unsafe-eval/.test(v); }, 'Content-Security-Policy (blocks injected scripts)'], ['x-content-type-options', function (v) { return /nosniff/i.test(v); }, 'X-Content-Type-Options'], ['referrer-policy', function (v) { return v.length > 0; }, 'Referrer-Policy'], ['permissions-policy', function (v) { return /camera=\(self\)/.test(v); }, 'Permissions-Policy (the check-in camera is allowed)']];
    if (location.protocol === 'https:') { want.push(['strict-transport-security', function (v) { return /max-age/.test(v); }, 'Strict-Transport-Security (https only)']); }
    want.forEach(function (w) { var v = r.headers.get(w[0]) || '', tr = document.createElement('tr'), a = document.createElement('td'); a.setAttribute('data-label', 'Header'); a.textContent = w[2]; tr.appendChild(a); var ok = v && w[1](v); cell(tr, ok ? 'Present' : 'MISSING', ok ? 'success' : 'bad'); if (!ok) { exposed++; } hrows.appendChild(tr); });
  }).catch(function () { hrows.textContent = 'Could not read the headers.'; });
  Promise.all(jobs.concat([hj])).then(function () {
    var s = document.createElement('div'); s.setAttribute('role', 'status');
    s.className = 'alert ' + (exposed ? 'bad' : (unsure ? 'warn' : 'info'));
    s.textContent = exposed ? 'Browser tests: ' + exposed + ' problem(s). Do not use the system for real data until they are fixed (see the red rows).' : (unsure ? 'Browser tests: nothing is exposed, but ' + unsure + ' answer(s) need a quick look by hand (orange rows).' : 'Browser tests: every private file is blocked and the security headers are present.');
    card.parentNode.insertBefore(s, card);
  });
})();
