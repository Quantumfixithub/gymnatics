/* Print button (no inline scripts are allowed by our strict Content-Security-Policy). */
document.querySelectorAll('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });
