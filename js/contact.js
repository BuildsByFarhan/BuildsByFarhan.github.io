(function () {
  'use strict';
  var d = document, w = window;
  var btn = d.querySelector('[data-copy]');
  var live = d.querySelector('[data-copy-live]');
  if (!btn) return;
  var timer = null;
  function done() {
    btn.textContent = 'Copied';
    btn.classList.remove('is-blink');
    void btn.offsetWidth;
    btn.classList.add('is-blink');
    if (live) { live.textContent = ''; w.setTimeout(function () { live.textContent = 'Email address copied'; }, 40); }
    if (timer) w.clearTimeout(timer);
    timer = w.setTimeout(function () { btn.textContent = 'Copy'; }, 2000);
  }
  function fallback(text) {
    var ta = d.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    d.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = d.execCommand('copy'); } catch (e) {}
    d.body.removeChild(ta);
    return ok;
  }
  btn.hidden = false;
  btn.addEventListener('click', function () {
    var text = btn.getAttribute('data-copy');
    if (w.navigator.clipboard && w.isSecureContext) {
      w.navigator.clipboard.writeText(text).then(done, function () { if (fallback(text)) done(); });
    } else if (fallback(text)) {
      done();
    }
  });
})();
