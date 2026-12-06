/* Desk check-in / check-out. Works with: a USB/Bluetooth scanner (types the code and presses Enter), typing an ID, name or phone,
   and the phone camera (BarcodeDetector where the browser has it, otherwise the bundled jsQR decoder).
   All results are built with textContent (never innerHTML). The server makes every decision; this page only shows the answer. */
(function () {
  'use strict';
  var GMS = window.GMS, base = (document.querySelector('meta[name="base-url"]') || {}).content || '';
  var $ = function (id) { return document.getElementById(id); };
  var desk = $('desk'), input = $('code'), form = $('desk-form'), go = $('desk-go'), result = $('result'), matches = $('matches'), inside = $('inside');
  if (!desk || !GMS) { return; }
  var canOverride = desk.getAttribute('data-override') === '1', busy = false, queue = [];

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) { n.className = cls; } if (text !== undefined) { n.textContent = text; } return n; }
  function mode() { return document.querySelector('input[name=mode]:checked').value; }
  // Never wipe the box here: a scanner may already be typing the NEXT code. The box is cleared when a code is submitted.
  function refocus() { input.focus(); }

  document.querySelectorAll('input[name=mode]').forEach(function (r) {
    r.addEventListener('change', function () { go.textContent = mode() === 'in' ? 'Check in' : 'Check out'; clearOut(); input.focus(); });
  });
  function clearOut() { result.textContent = ''; result.className = 'result'; matches.hidden = true; matches.textContent = ''; }

  /* ---------- talking to the server ---------- */
  function call(payload) {
    payload.action = mode() === 'in' ? 'checkin' : 'checkout';
    return GMS.api(base + '/api/attendance.php', { method: 'POST', body: payload }).catch(function (e) {
      // A refusal ("already checked in", "membership expired", "not found"...) is a normal answer, not an error: show it as the server wrote it.
      if (e && e.data && e.data.result) { return e.data; }
      if (e && e.status === 403) { return { ok: false, result: 'forbidden', message: 'You do not have permission to do this.' }; }
      return { ok: false, result: 'error', message: (e && e.message) || 'Something went wrong. Please try again.' };
    });
  }
  function run(payload) {
    // The Submit button is NEVER disabled: browsers ignore Enter in a form whose default button is disabled, which would
    // silently drop a scanner's next code. Scans that arrive while one is being processed wait in line and run in order.
    if (busy) { queue.push(payload); return; }
    busy = true; desk.setAttribute('aria-busy', 'true');
    call(payload).then(function (r) { show(r, payload); }).then(function () {
      busy = false; desk.removeAttribute('aria-busy'); refreshInside();
      if (queue.length) { run(queue.shift()); } else { refocus(); }
    });
  }

  /* ---------- showing the answer ---------- */
  function person(m) {
    var wrap = el('div', 'who');
    if (m.photo) { var img = el('img', 'thumb big'); img.src = m.photo; img.alt = 'Photo of ' + m.name; img.width = 72; img.height = 72; wrap.appendChild(img); }
    else { wrap.appendChild(el('span', 'thumb big', (m.name || '?').charAt(0).toUpperCase())); }
    var d = el('div'); d.appendChild(el('b', '', m.name)); d.appendChild(el('span', 'mu sm', m.code + (m.plan ? ' · ' + m.plan : '')));
    var st = el('span', 'badge ' + m.state, m.state_label); d.appendChild(el('span', 'mu sm', ' ')); d.appendChild(st);
    if (m.expiry) { d.appendChild(el('span', 'mu sm', ' · valid until ' + m.expiry)); }
    wrap.appendChild(d); return wrap;
  }
  function panel(kind, title, r) {
    result.textContent = ''; matches.hidden = true; matches.textContent = '';
    result.className = 'result ' + kind; result.appendChild(el('div', 'result-t', title));
    if (r.member) { result.appendChild(person(r.member)); }
    if (r.warning) { result.appendChild(el('div', 'result-w', r.warning)); }
    return result;
  }
  function show(r, payload) {
    if (r.result === 'checked_in') { panel('ok', r.message + ' ' + (r.time || ''), r); return; }
    if (r.result === 'checked_out') { panel('ok', r.message + ' (' + r.duration + ')', r); return; }
    if (r.result === 'already_in') {
      var p = panel('warn', r.message + (r.since ? ' (since ' + r.since + ')' : ''), r);
      if (r.can_check_out && r.member) {
        var b = el('button', 'btn sm', 'Check out now'); b.type = 'button';
        b.addEventListener('click', function () { document.querySelector('input[name=mode][value=out]').checked = true; go.textContent = 'Check out'; run({ member_id: r.member.id }); });
        p.appendChild(b);
      }
      return;
    }
    if (r.result === 'not_in') { panel('warn', r.message, r); return; }
    if (r.result === 'blocked' || r.result === 'override_needs_reason') {
      var p2 = panel('bad', r.message, r);
      if (r.can_override && r.member) {
        var ob = el('button', 'btn s sm', 'Override…'); ob.type = 'button';
        ob.addEventListener('click', function () { askOverride(r); });
        p2.appendChild(ob);
      }
      return;
    }
    if (r.result === 'choose') { showMatches(r.matches); return; }
    panel('bad', r.message || 'Something went wrong.', r);
  }
  function showMatches(list) {
    result.textContent = ''; result.className = 'result'; matches.textContent = ''; matches.hidden = false;
    matches.appendChild(el('div', 'result-t', 'Choose the member:'));
    list.forEach(function (m) {
      var row = el('div', 'match'); row.appendChild(person(m));
      var b = el('button', 'btn sm', mode() === 'in' ? 'Check in' : 'Check out'); b.type = 'button';
      b.addEventListener('click', function () { run({ member_id: m.id, source: 'typed' }); });
      row.appendChild(b); matches.appendChild(row);
    });
  }

  /* ---------- override dialog (only offered to people the server allows) ---------- */
  var ovModal = $('ov-modal'), ovReason = $('ov-reason'), ovErr = $('ov-err'), ovCurrent = null;
  function askOverride(r) {
    ovCurrent = r; $('ov-why').textContent = r.member.name + ': ' + r.message; ovReason.value = ''; ovErr.hidden = true; ovModal.hidden = false; ovReason.focus();
  }
  function closeOverride() { ovModal.hidden = true; ovCurrent = null; input.focus(); }
  $('ov-cancel').addEventListener('click', closeOverride);
  ovModal.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeOverride(); } });
  $('ov-go').addEventListener('click', function () {
    var reason = ovReason.value.trim();
    if (reason.length < 3) { ovErr.textContent = 'Please give a reason (at least 3 characters).'; ovErr.hidden = false; ovReason.focus(); return; }
    var id = ovCurrent.member.id; closeOverride(); run({ member_id: id, override: true, override_reason: reason });
  });

  /* ---------- typing / scanner input ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (v === '') { return; }
    run({ input: v, source: 'typed' });
    input.value = '';
  });

  /* ---------- who is inside ---------- */
  function refreshInside() {
    GMS.api(base + '/api/attendance.php?action=inside').then(function (d) {
      $('s-in').textContent = d.summary.inside; $('s-visits').textContent = d.summary.visits; $('s-members').textContent = d.summary.members;
      inside.textContent = '';
      if (!d.inside.length) { inside.appendChild(el('div', 'mu', 'Nobody is checked in right now.')); return; }
      d.inside.forEach(function (m) {
        var row = el('div', 'match'), w = el('div', 'who');
        if (m.thumb) { var i = el('img', 'thumb'); i.src = m.thumb; i.alt = ''; i.width = 42; i.height = 42; w.appendChild(i); } else { w.appendChild(el('span', 'thumb', (m.name || '?').charAt(0).toUpperCase())); }
        var t = el('div'); t.appendChild(el('b', '', m.name)); t.appendChild(el('span', 'mu sm', m.code + ' · in since ' + m.since + (m.override ? ' · override' : ''))); w.appendChild(t); row.appendChild(w);
        var b = el('button', 'btn s sm', 'Check out'); b.type = 'button';
        b.addEventListener('click', function () { document.querySelector('input[name=mode][value=out]').checked = true; go.textContent = 'Check out'; run({ member_id: m.id }); });
        row.appendChild(b); inside.appendChild(row);
      });
    }).catch(function () { inside.textContent = 'Could not load the list.'; });
  }
  refreshInside(); input.focus();

  /* ---------- camera scanning ---------- */
  var scanBtn = $('scan-btn'), note = $('scan-note'), camModal = $('cam-modal'), video = $('cam-video'), camMsg = $('cam-msg');
  var stream = null, timer = null, detector = null, canvas = null, lastCode = '', lastAt = 0, jsqrReady = null;
  var hasCamera = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  if (hasCamera) { scanBtn.hidden = false; }
  else { note.hidden = false; note.textContent = 'Camera scanning is not available on this device or connection (it needs a secure https page). You can still type or use a scanner.'; }

  function loadJsQR() {
    if (window.jsQR) { return Promise.resolve(); }
    if (!jsqrReady) {
      jsqrReady = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = base + '/assets/js/vendor/jsQR.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    }
    return jsqrReady;
  }
  function stopCamera() {
    if (timer) { clearInterval(timer); timer = null; }
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    video.srcObject = null; camModal.hidden = true;
  }
  function onCode(raw, format) {
    var now = Date.now(); raw = String(raw || '').trim();
    if (!raw || (raw === lastCode && now - lastAt < 3000)) { return; }
    lastCode = raw; lastAt = now; stopCamera();
    var isBarcode = format && format !== 'qr_code';
    run({ input: raw, source: isBarcode ? 'barcode' : 'qr' });
  }
  function startLoop() {
    var useNative = typeof window.BarcodeDetector === 'function';
    if (useNative) { try { detector = new window.BarcodeDetector({ formats: ['qr_code', 'code_128'] }); } catch (e) { detector = null; useNative = false; } }
    canvas = canvas || document.createElement('canvas');
    timer = setInterval(function () {
      if (!video.videoWidth) { return; }
      if (detector) {
        detector.detect(video).then(function (codes) { if (codes && codes.length) { onCode(codes[0].rawValue, codes[0].format); } }).catch(function () {});
      } else if (window.jsQR) {
        var w = Math.min(640, video.videoWidth), h = Math.round(video.videoHeight * (w / video.videoWidth));
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(video, 0, 0, w, h);
        var code = window.jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
        if (code && code.data) { onCode(code.data, 'qr_code'); }
      }
    }, 200);
  }
  scanBtn.addEventListener('click', function () {
    camMsg.textContent = 'Starting the camera…'; camModal.hidden = false;
    var prep = typeof window.BarcodeDetector === 'function' ? Promise.resolve() : loadJsQR();
    prep.then(function () { return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); })
      .then(function (s) { stream = s; video.srcObject = s; return video.play(); })
      .then(function () { camMsg.textContent = 'Point the camera at the QR code' + (typeof window.BarcodeDetector === 'function' ? ' or barcode' : '') + '.'; startLoop(); })
      .catch(function (e) {
        stopCamera(); camModal.hidden = false;
        camMsg.textContent = (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) ? 'Camera permission was refused. Allow the camera for this site, or type the code instead.'
          : (e && e.name === 'NotFoundError') ? 'No camera was found on this device.' : 'The camera could not be started. You can still type the code.';
      });
  });
  $('cam-close').addEventListener('click', function () { stopCamera(); input.focus(); });
  camModal.addEventListener('keydown', function (e) { if (e.key === 'Escape') { stopCamera(); input.focus(); } });
  window.addEventListener('pagehide', stopCamera);
})();
