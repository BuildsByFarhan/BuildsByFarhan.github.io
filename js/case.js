(function () {
  'use strict';
  var d = document, w = window, FA = w.FA;
  if (!FA) return;
  /* Case hero figure counts once, 400 ms after load; the number stays visible the whole time */
  FA.each(d.querySelectorAll('[data-count-load]'), function (el) {
    if (FA.calm()) return;
    FA.runCount(el, 400);
  });
})();

/* WhatsApp agent: the sample chat plays step by step. Tap a step, use the buttons, or let it run. */
(function () {
  var sec = document.querySelector('[data-wa]');
  if (!sec) return;
  var h = document.documentElement;
  var calm = function () { return h.classList.contains('calm') || window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var msgs = [].slice.call(sec.querySelectorAll('.wa__m'));
  var steps = [].slice.call(sec.querySelectorAll('.wa__step'));
  var prev = sec.querySelector('[data-prev]'), next = sec.querySelector('[data-next]'), auto = sec.querySelector('[data-auto]');
  var cur = -1, timer = 0, playing = !calm(), visible = false;
  sec.classList.add('is-live');
  function show(n) {
    n = Math.max(0, Math.min(steps.length - 1, n));
    msgs.forEach(function (m) {
      var s = +m.getAttribute('data-step'), on = s <= n, was = m.classList.contains('is-shown');
      m.classList.toggle('is-shown', on);
      m.classList.toggle('is-new', on && !was);
    });
    steps.forEach(function (b, i) { b.setAttribute('aria-pressed', i === n ? 'true' : 'false'); });
    prev.disabled = n === 0; next.disabled = n === steps.length - 1;
    cur = n;
  }
  function stop() { clearInterval(timer); timer = 0; }
  function run() {
    stop();
    if (!playing || !visible || calm()) return;
    timer = setInterval(function () { show(cur >= steps.length - 1 ? 0 : cur + 1); }, 2800);
  }
  function setPlay(p) { playing = p; auto.textContent = p ? 'Pause' : 'Play'; auto.setAttribute('aria-pressed', p ? 'true' : 'false'); run(); }
  steps.forEach(function (b, i) { b.addEventListener('click', function () { setPlay(false); show(i); }); });
  prev.addEventListener('click', function () { setPlay(false); show(cur - 1); });
  next.addEventListener('click', function () { setPlay(false); show(cur + 1); });
  auto.addEventListener('click', function () { setPlay(!playing); });
  if (calm()) { show(steps.length - 1); auto.textContent = 'Play'; auto.setAttribute('aria-pressed', 'false'); }
  else show(0);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; run(); }, { threshold: 0.25 }).observe(sec);
  else { visible = true; run(); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else run(); });
})();

/* Diagram reveal */
(function () {
  var el = document.querySelector('.mk');
  if (!el) return;
  if (!('IntersectionObserver' in window)) { el.classList.add('is-in'); return; }
  new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { el.classList.add('is-in'); o.disconnect(); } }, { threshold: 0.2 }).observe(el);
})();
