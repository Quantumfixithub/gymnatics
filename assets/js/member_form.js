/* Photo field: preview + shrink big phone photos in the browser before upload (a 6 MB camera photo becomes ~200 KB).
   The server re-checks and re-encodes everything, so this is a convenience, not a security control. */
(function () {
  'use strict';
  var input = document.getElementById('photo'), prev = document.getElementById('photo-preview');
  if (!input) { return; }
  var help = input.parentNode.querySelector('.help'), original = help ? help.textContent : '';
  function say(t, bad) { if (help) { help.textContent = t; help.className = bad ? 'error-text' : 'help'; } }
  input.addEventListener('change', function () {
    var f = input.files && input.files[0];
    if (!f) { return; }
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { say('Please choose a JPG, PNG or WebP photo.', true); input.value = ''; return; }
    var reader = new FileReader();
    reader.onerror = function () { say('That file could not be read.', true); input.value = ''; };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { say('That file is not a readable image.', true); input.value = ''; };
      img.onload = function () {
        var max = 1200, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) {
          if (!b) { return; }
          try { var dt = new DataTransfer(); dt.items.add(new File([b], 'photo.jpg', { type: 'image/jpeg' })); input.files = dt.files; } catch (e) { /* older browser: original file is uploaded; server limit applies */ }
          if (prev) { prev.src = c.toDataURL('image/jpeg', 0.8); prev.hidden = false; }
          say(original, false);
        }, 'image/jpeg', 0.85);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  });
})();
