/* Copy-to-clipboard for the one-time set-password link (falls back to selecting the text). */
document.querySelectorAll('[data-copy]').forEach(function (b) {
  b.addEventListener('click', function () {
    var inp = document.getElementById(b.getAttribute('data-copy')); if (!inp) { return; }
    inp.focus(); inp.select();
    var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy link'; }, 2500); };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(inp.value).then(done, function () { document.execCommand && document.execCommand('copy'); done(); }); }
    else { try { document.execCommand('copy'); done(); } catch (e) { /* the text is selected: the owner can copy it by hand */ } }
  });
});
