/* Membership card: ONE drawing routine used for the screen, for printing and for the PNG download, so they can never differ.
   Canvas = 1011 x 638 px = a credit-card-size card (85.6 x 54 mm) at 300 dpi. Everything is drawn with canvas text and shapes
   (never innerHTML), so a hostile member name can only ever appear as pixels.
   QR: the bundled qrcode-generator. Barcode: our own Code 128 (set B) encoder, checked against an independent decoder in the tests. */
(function () {
  'use strict';
  var W = 1011, H = 638, FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif', MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  var GMS = window.GMS, base = (document.querySelector('meta[name="base-url"]') || {}).content || '';

  /* ---------- Code 128 (set B: printable ASCII 32-126) ---------- */
  var PAT = ['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];
  function code128(text) {
    var v = [104], i, sum = 104;
    for (i = 0; i < text.length; i++) { var c = text.charCodeAt(i); if (c < 32 || c > 126) { throw new Error('unsupported character'); } v.push(c - 32); sum += (i + 1) * (c - 32); }
    v.push(sum % 103, 106);
    var widths = []; v.forEach(function (x) { PAT[x].split('').forEach(function (d) { widths.push(parseInt(d, 10)); }); });
    return widths;                                   // alternating bar, space, bar... starting with a bar
  }

  /* ---------- drawing helpers ---------- */
  function lum(hex) { var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
  function fit(ctx, text, font, maxW, startPx) {            // shrink the font until the text fits the width
    var px = startPx; do { ctx.font = font.replace('{px}', px); px -= 2; } while (ctx.measureText(text).width > maxW && px > 18); return ctx.font;
  }
  function wrap(ctx, text, maxW, maxLines) {
    var words = text.split(/\s+/), lines = [], line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width <= maxW || !line) { line = test; } else { lines.push(line); line = w; }
    });
    if (line) { lines.push(line); }
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); var l = lines[maxLines - 1]; while (l.length > 1 && ctx.measureText(l + '…').width > maxW) { l = l.slice(0, -1); } lines[maxLines - 1] = l + '…'; }
    lines = lines.map(function (s) { while (s.length > 1 && ctx.measureText(s).width > maxW) { s = s.slice(0, -1); } return s; });   // a single huge word
    return lines;
  }
  function loadImage(src) {
    return new Promise(function (res) { if (!src) { res(null); return; } var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; });
  }

  function draw(canvas, d) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    return loadImage(d.photo).then(function (img) {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      // header band in the gym's brand colour
      var dark = lum(d.color) > 0.55; ctx.fillStyle = d.color; ctx.fillRect(0, 0, W, 118);
      ctx.fillStyle = dark ? '#18202e' : '#ffffff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.font = fit(ctx, d.gym, 'bold {px}px ' + FONT, W - 96, 54); ctx.fillText(d.gym, 48, 60);
      // photo (cover-fit) or initial
      var px = 48, py = 150, pw = 215, ph = 276;
      if (img) {
        ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
        var s = Math.max(pw / img.width, ph / img.height), w = img.width * s, h = img.height * s; ctx.drawImage(img, px + (pw - w) / 2, py + (ph - h) / 2, w, h); ctx.restore();
      } else {
        ctx.fillStyle = '#eef0f4'; ctx.fillRect(px, py, pw, ph); ctx.fillStyle = '#7a8394'; ctx.textAlign = 'center'; ctx.font = 'bold 120px ' + FONT;
        ctx.fillText((Array.from(d.name)[0] || '?').toUpperCase(), px + pw / 2, py + ph / 2 + 6); ctx.textAlign = 'left';
      }
      ctx.strokeStyle = '#cfd4dc'; ctx.lineWidth = 2; ctx.strokeRect(px, py, pw, ph);
      // name, ID, card number
      var tx = 292, tw = 392; ctx.fillStyle = '#111111'; ctx.textBaseline = 'alphabetic';
      ctx.font = 'bold 46px ' + FONT; var lines = wrap(ctx, d.name, tw, 2), y = 190;
      lines.forEach(function (l) { ctx.fillText(l, tx, y); y += 54; });
      y = Math.max(y + 14, 300);
      ctx.fillStyle = '#5b6474'; ctx.font = '24px ' + FONT; ctx.fillText('MEMBER ID', tx, y);
      ctx.fillStyle = '#111111'; ctx.font = fit(ctx, d.code, 'bold {px}px ' + MONO, tw, 48); ctx.fillText(d.code, tx, y + 52);
      ctx.fillStyle = '#5b6474'; ctx.font = '24px ' + FONT; ctx.fillText('CARD', tx, y + 100);
      ctx.fillStyle = '#111111'; ctx.font = fit(ctx, d.cardNo, '{px}px ' + MONO, tw, 32); ctx.fillText(d.cardNo, tx, y + 136);
      // QR code (white quiet zone included)
      var qr = window.qrcode(0, 'M'); qr.addData(d.qr, 'Byte'); qr.make(); var n = qr.getModuleCount(), box = 270, qx = 706, qy = 150, quiet = 2, cell = Math.floor(box / (n + quiet * 2));
      ctx.fillStyle = '#ffffff'; ctx.fillRect(qx, qy, box, box); ctx.strokeStyle = '#cfd4dc'; ctx.strokeRect(qx, qy, box, box);
      var qs = cell * (n + quiet * 2), ox = qx + Math.floor((box - qs) / 2) + quiet * cell, oy = qy + Math.floor((box - qs) / 2) + quiet * cell;
      ctx.fillStyle = '#000000'; for (var r = 0; r < n; r++) { for (var c = 0; c < n; c++) { if (qr.isDark(r, c)) { ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell); } } }
      ctx.fillStyle = '#5b6474'; ctx.font = '22px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('Scan at the front desk', qx + box / 2, qy + box + 30); ctx.textAlign = 'left';
      // Code 128 barcode of the member ID
      var widths = code128(d.code), total = widths.reduce(function (a, b) { return a + b; }, 0), quietMods = 12, mod = Math.max(2, Math.floor((W - 96) / (total + quietMods * 2)));
      var bw = mod * (total + quietMods * 2), bx = Math.floor((W - bw) / 2), by = 482, bh = 100;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by - 8, bw, bh + 16); ctx.fillStyle = '#000000';
      var x = bx + quietMods * mod; widths.forEach(function (wd, i) { if (i % 2 === 0) { ctx.fillRect(x, by, wd * mod, bh); } x += wd * mod; });
      ctx.fillStyle = '#111111'; ctx.font = '26px ' + MONO; ctx.textAlign = 'center'; ctx.fillText(d.code, W / 2, by + bh + 36); ctx.textAlign = 'left';
      // thin outline = cutting guide
      ctx.strokeStyle = '#b8bfcb'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, W - 4, H - 4);
      canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Membership card for ' + d.name + ', member ID ' + d.code);
      canvas.dataset.ready = '1';
    });
  }

  var canvases = [].slice.call(document.querySelectorAll('canvas[data-card]'));
  var jobs = canvases.map(function (cv) { var d; try { d = JSON.parse(cv.getAttribute('data-card')); } catch (e) { return Promise.resolve(); } return draw(cv, d); });
  Promise.all(jobs).then(function () { document.documentElement.setAttribute('data-cards-ready', '1'); });

  /* ---------- buttons ---------- */
  function printed(ids) { return GMS ? GMS.api(base + '/api/cards.php', { method: 'POST', body: { action: 'printed', ids: ids } }).catch(function () { }) : Promise.resolve(); }
  document.querySelectorAll('[data-card-print]').forEach(function (b) {
    b.addEventListener('click', function () {
      var ids = (b.getAttribute('data-card-print') || '').split(',').filter(Boolean).map(Number);
      var go = b.hasAttribute('data-record') ? printed(ids) : Promise.resolve(); go.then(function () { window.print(); });
    });
  });
  document.querySelectorAll('[data-card-download]').forEach(function (b) {
    b.addEventListener('click', function () {
      var cv = document.querySelector('canvas[data-card]'); if (!cv || !cv.dataset.ready) { return; }
      cv.toBlob(function (blob) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = b.getAttribute('data-card-download') + '-card.png';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      }, 'image/png');
    });
  });
  /* list page: select all / count */
  var all = document.getElementById('sel-all'), boxes = [].slice.call(document.querySelectorAll('input[name="ids[]"]')), cnt = document.getElementById('sel-count'), go = document.getElementById('sel-go');
  function sync() { var n = boxes.filter(function (b) { return b.checked; }).length; if (cnt) { cnt.textContent = n + ' selected'; } if (go) { go.disabled = n === 0; } }
  if (all) { all.addEventListener('change', function () { boxes.forEach(function (b) { b.checked = all.checked; }); sync(); }); }
  boxes.forEach(function (b) { b.addEventListener('change', sync); }); sync();
  window.GMS_CARD = { code128: code128 };
})();
