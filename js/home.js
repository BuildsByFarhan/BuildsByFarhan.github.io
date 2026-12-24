(function () {
  'use strict';
  var d = document, w = window, h = d.documentElement, FA = w.FA;
  if (!FA) return;

  /* Loader: CSS runs the bar and the shutter; JS runs the counter and clears the state */
  (function loader() {
    if (!h.classList.contains('is-loading')) return;
    try { w.sessionStorage.setItem('fa-loader-seen', '1'); } catch (e) {}
    var count = d.querySelector('[data-loader-count]');
    var t0 = null;
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      h.classList.remove('is-loading');
      FA.removeTick(tick);
    }
    function tick(t) {
      if (t0 === null) t0 = t;
      var el = t - t0;
      var p = Math.min(1, Math.max(0, (el - 100) / 900));
      var v = Math.round((1 - Math.pow(1 - p, 3)) * 100);
      if (count) count.textContent = String(v).padStart(3, '0') + '%';
      if (el >= 1550) finish();
    }
    FA.addTick(tick);
    w.setTimeout(finish, 2000);
    FA.onCalm(finish);
  })();

  /* Rotating phrase and chips */
  (function phrase() {
    var build = d.querySelector('[data-build]');
    if (!build) return;
    var items = build.querySelectorAll('.hero__phrase-item');
    var lines = d.querySelectorAll('.hero__line');
    var phraseBox = d.getElementById('hero-phrase');
    var chipsSpans = build.querySelectorAll('[data-chip]');
    var chips = [];
    FA.each(items, function (it, i) { it.hidden = false; if (i) it.setAttribute('aria-hidden', 'true'); });
    FA.each(lines, function (ln, i) { ln.hidden = false; if (i) ln.setAttribute('aria-hidden', 'true'); });
    FA.each(chipsSpans, function (sp, i) {
      var b = d.createElement('button');
      b.type = 'button';
      b.className = sp.className;
      b.innerHTML = sp.innerHTML;
      b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.setAttribute('aria-controls', 'hero-phrase hero-lines');
      sp.parentNode.replaceChild(b, sp);
      chips.push(b);
    });
    var cur = 0;
    var stopped = false;
    var hover = false;
    var inView = true;
    var outTimer = null;
    function set(i) {
      if (i === cur) return;
      var old = items[cur];
      var calm = FA.calm();
      FA.each(items, function (it) { it.classList.remove('is-out'); });
      old.classList.remove('is-active');
      old.setAttribute('aria-hidden', 'true');
      if (!calm) {
        old.classList.add('is-out');
        if (outTimer) w.clearTimeout(outTimer);
        outTimer = w.setTimeout(function () { old.classList.remove('is-out'); }, 320);
      }
      items[i].classList.add('is-active');
      items[i].removeAttribute('aria-hidden');
      FA.each(lines, function (ln, k) {
        ln.classList.toggle('is-active', k === i);
        if (k === i) ln.removeAttribute('aria-hidden'); else ln.setAttribute('aria-hidden', 'true');
      });
      chips.forEach(function (c, k) { c.setAttribute('aria-pressed', String(k === i)); c.classList.toggle('is-active', k === i); });
      cur = i;
    }
    chips.forEach(function (c, i) {
      c.addEventListener('click', function () {
        stopped = true;
        if (phraseBox) phraseBox.setAttribute('aria-live', 'polite');
        set(i);
      });
      c.addEventListener('focus', function () { hover = true; });
      c.addEventListener('blur', function () { hover = false; });
    });
    build.addEventListener('pointerenter', function () { hover = true; });
    build.addEventListener('pointerleave', function () { hover = false; });
    if (FA.hasIO) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }).observe(build);
    }
    var introDelay = h.classList.contains('intro-late') ? 2100 : 900;
    w.setTimeout(function () {
      w.setInterval(function () {
        if (stopped || hover || !inView || FA.calm() || d.hidden) return;
        set((cur + 1) % items.length);
      }, 3200);
    }, introDelay);
  })();

  /* Process line */
  (function processLine() {
    var sec = d.querySelector('[data-process]');
    if (!sec) return;
    var spine = sec.querySelector('.process__spine');
    var fill = sec.querySelector('.process__fill');
    var dot = sec.querySelector('.process__dot');
    var steps = sec.querySelectorAll('.pstep');
    if (!spine || !fill) return;
    var marks = [];
    function measure() {
      var sr = spine.getBoundingClientRect();
      marks = [];
      FA.each(steps, function (s) {
        var m = s.querySelector('.pstep__mark');
        var r = m.getBoundingClientRect();
        marks.push({ el: s, at: (r.top + r.height / 2 - sr.top) / Math.max(1, sr.height) });
      });
    }
    var lastP = -1;
    function update() {
      if (FA.calm()) return;
      var r = spine.getBoundingClientRect();
      var vh = w.innerHeight || h.clientHeight;
      var p = FA.clamp((vh / 2 - r.top) / Math.max(1, r.height), 0, 1);
      if (Math.abs(p - lastP) < 0.0005) return;
      lastP = p;
      fill.style.transform = 'scaleY(' + p.toFixed(4) + ')';
      if (dot) dot.style.transform = 'translate3d(0,' + (p * r.height).toFixed(1) + 'px,0)';
      marks.forEach(function (m) { if (p >= m.at - 0.01) m.el.classList.add('is-lit'); });
    }
    function live() {
      if (FA.calm()) return;
      sec.classList.add('is-live');
      measure();
      lastP = -1;
      update();
    }
    live();
    FA.onScroll(update);
    w.addEventListener('resize', function () { measure(); lastP = -1; update(); });
    FA.onCalm(function () {
      sec.classList.remove('is-live');
      fill.style.transform = '';
      if (dot) dot.style.transform = '';
    });
    FA.onMotion(live);
  })();
})();

/* Intro statement: words start dim and light up as they scroll toward the middle of the screen. */
(function () {
  var p = document.querySelector('.intro__statement');
  var h = document.documentElement;
  if (!p || h.classList.contains('calm') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var words = [];
  (function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          var s = document.createElement('span');
          s.className = 'intro__w'; s.textContent = part; frag.appendChild(s); words.push({ el: s, v: 0 });
        });
        node.replaceChild(frag, n);
      } else if (n.nodeType === 1) split(n);
    });
  })(p);
  p.classList.add('is-lit-ready');
  var ticking = false;
  function update() {
    ticking = false;
    if (h.classList.contains('calm')) { words.forEach(function (w) { w.el.style.opacity = ''; }); return; }
    var vh = window.innerHeight, pr = p.getBoundingClientRect();
    if (pr.top > vh || pr.bottom < -vh) return;
    var start = vh * 0.88, end = vh * 0.5, lh = parseFloat(getComputedStyle(p).lineHeight) || 40;
    words.forEach(function (w) {
      if (w.v >= 1) return;
      var r = w.el.getBoundingClientRect();
      var y = r.top + ((r.left - pr.left) / Math.max(1, pr.width)) * lh;
      var v = Math.max(0, Math.min(1, (start - y) / (start - end)));
      if (v > w.v) { w.v = v; w.el.style.opacity = (0.2 + 0.8 * v).toFixed(3); }
    });
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

/* Milestone figures: a thin outline that fills with light from left to right as it scrolls into place. */
(function () {
  var h = document.documentElement;
  var figs = Array.prototype.slice.call(document.querySelectorAll('.stat__fig'));
  if (!figs.length || h.classList.contains('calm') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var items = figs.map(function (f) {
    var fill = document.createElement('span'); fill.className = 'stat__fill';
    while (f.firstChild) fill.appendChild(f.firstChild);
    var ol = fill.cloneNode(true); ol.className = 'stat__ol'; ol.setAttribute('aria-hidden', 'true');
    f.appendChild(ol); f.appendChild(fill); f.classList.add('is-fillable');
    return { f: f, fill: fill, v: 0 };
  });
  var ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight;
    items.forEach(function (it) {
      if (it.v >= 1) return;
      if (h.classList.contains('calm')) { it.v = 1; it.fill.style.clipPath = 'none'; it.f.style.transform = ''; return; }
      var r = it.f.getBoundingClientRect();
      var v = Math.max(0, Math.min(1, (vh * 0.92 - r.top) / (vh * 0.34)));
      if (v > it.v) {
        it.v = v;
        it.fill.style.clipPath = v >= 1 ? 'none' : 'inset(-10% ' + ((1 - v) * 100).toFixed(1) + '% -10% -5%)';
        it.f.style.transform = v >= 1 ? '' : 'translate3d(' + ((1 - v) * -14).toFixed(1) + 'px,0,0)';
      }
    });
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

/* "What I build": hovering a service shows a floating preview of the project behind it. */
(function () {
  var h = document.documentElement;
  var items = [].slice.call(document.querySelectorAll('details.acc__item[name="build"]'));
  if (!items.length || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var MAP = ['recruitment.html', 'recruitment.html', 'whatsapp-agent.html', 'updater.html', 'placefy.html', 'servemind.html'];
  function plateFor(href) {
    var a = document.querySelector('.prow a[href="' + href + '"]');
    var row = a && a.closest('.prow');
    return row ? row.querySelector('.plate') : null;
  }
  var peek = document.createElement('div');
  peek.className = 'peek'; peek.setAttribute('aria-hidden', 'true');
  document.body.appendChild(peek);
  var tx = 0, ty = 0, x = 0, y = 0, on = false, raf = 0, cur = -1;
  function loop() {
    raf = 0;
    x += (tx - x) * 0.2; y += (ty - y) * 0.2;
    var rot = Math.max(-8, Math.min(8, (tx - x) * 0.08));
    peek.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
    if (on && (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3)) raf = requestAnimationFrame(loop);
  }
  function place(e) {
    var w = 300, hh = 190;
    tx = Math.min(window.innerWidth - w - 16, e.clientX + 28);
    ty = Math.max(84, Math.min(window.innerHeight - hh - 16, e.clientY - hh / 2));
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function hide() { on = false; peek.classList.remove('is-on'); }
  items.forEach(function (it, i) {
    var sum = it.querySelector('summary'), plate = plateFor(MAP[i]);
    if (!sum || !plate) return;
    sum.addEventListener('pointerenter', function (e) {
      if (h.classList.contains('calm') || it.open) return;
      if (cur !== i) {
        peek.textContent = '';
        var c = plate.cloneNode(true); c.classList.remove('plate-small'); c.removeAttribute('style');
        [].forEach.call(c.querySelectorAll('img'), function (im) { im.loading = 'eager'; });
        peek.appendChild(c); cur = i;
      }
      place(e);
      if (!on) { x = tx; y = ty; peek.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; }
      on = true; peek.classList.add('is-on');
    });
    sum.addEventListener('pointermove', function (e) { if (on) place(e); });
    sum.addEventListener('pointerleave', hide);
    sum.addEventListener('click', hide);
  });
  window.addEventListener('scroll', hide, { passive: true });
})();
