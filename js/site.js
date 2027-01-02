(function () {
  'use strict';
  var d = document, w = window, h = d.documentElement;
  var mm = function (q) { return w.matchMedia ? w.matchMedia(q) : { matches: false, addEventListener: function () {} }; };
  var fineMQ = mm('(hover: hover) and (pointer: fine)');
  var coarseOnly = mm('(pointer: coarse)');
  var deskMQ = mm('(min-width: 1024px)');
  var hasIO = 'IntersectionObserver' in w;

  function calm() { return h.classList.contains('calm'); }
  function fine() { return fineMQ.matches; }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  /* Shared animation loop */
  var ticks = [];
  var lenis = null;
  var looping = false;
  function loop(t) {
    if (lenis) lenis.raf(t);
    for (var i = 0; i < ticks.length; i += 1) ticks[i](t);
    w.requestAnimationFrame(loop);
  }
  function startLoop() { if (!looping) { looping = true; w.requestAnimationFrame(loop); } }
  function addTick(fn) { ticks.push(fn); startLoop(); }

  var calmHandlers = [];
  function onCalm(fn) { calmHandlers.push(fn); }

  /* Scroll state */
  var scrollFns = [];
  function onScroll(fn) { scrollFns.push(fn); }
  var scrollQueued = false;
  function handleScroll() {
    scrollQueued = false;
    var y = w.scrollY || w.pageYOffset || 0;
    h.classList.toggle('is-scrolled', y > 24);
    if (y > 4) h.classList.add('has-scrolled');
    for (var i = 0; i < scrollFns.length; i += 1) scrollFns[i](y);
  }
  w.addEventListener('scroll', function () {
    if (!scrollQueued) { scrollQueued = true; w.requestAnimationFrame(handleScroll); }
  }, { passive: true });

  /* Lenis */
  function initLenis() {
    if (lenis || calm() || !w.Lenis) return;
    if (coarseOnly.matches && !fine()) return;
    if (!fine()) return;
    try {
      lenis = new w.Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false, wheelMultiplier: 1 });
      startLoop();
    } catch (e) { lenis = null; }
  }
  function scrollToEl(el) {
    if (!el) return;
    if (lenis) {
      lenis.scrollTo(el, { offset: -96 });
    } else {
      var top = el.getBoundingClientRect().top + (w.scrollY || 0) - 96;
      w.scrollTo(0, Math.max(0, top));
    }
  }
  d.addEventListener('click', function (e) {
    if (!lenis || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a || a.hasAttribute('data-no-lenis') || a.closest('[data-tabs]')) return;
    var id = a.getAttribute('href').slice(1);
    var t = id ? d.getElementById(id) : null;
    if (!t) return;
    e.preventDefault();
    if (id === 'top') lenis.scrollTo(0); else lenis.scrollTo(t, { offset: -96 });
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    try { t.focus({ preventScroll: true }); } catch (err) { t.focus(); }
    if (w.history && w.history.replaceState) w.history.replaceState(null, '', '#' + id);
  });

  /* Pill nav highlight */
  function initNav() {
    var ul = d.querySelector('.pillnav ul');
    if (!ul) return;
    var hl = ul.querySelector('.pillnav__hl');
    var links = ul.querySelectorAll('a');
    var cur = ul.querySelector('a[aria-current="page"]') || null;
    if (!hl) return;
    function place(a) {
      if (!a) { hl.style.setProperty('--hl-l', '0px'); hl.style.setProperty('--hl-r', '100%'); return; }
      var li = a.parentElement;
      var L = li.offsetLeft;
      var R = ul.clientWidth - (L + li.offsetWidth);
      hl.style.setProperty('--hl-l', L + 'px');
      hl.style.setProperty('--hl-r', R + 'px');
    }
    h.classList.add('has-hl');
    place(cur);
    w.requestAnimationFrame(function () { w.requestAnimationFrame(function () { hl.classList.add('is-ready'); }); });
    each(links, function (a) {
      a.addEventListener('pointerenter', function () { place(a); });
      a.addEventListener('focus', function () { place(a); });
    });
    ul.addEventListener('pointerleave', function () { place(cur); });
    ul.addEventListener('focusout', function (e) { if (!ul.contains(e.relatedTarget)) place(cur); });
    function re() { hl.classList.remove('is-ready'); place(cur); w.requestAnimationFrame(function () { hl.classList.add('is-ready'); }); }
    w.addEventListener('resize', re);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(re);
  }

  /* Local time in Pakistan */
  function pkTime() {
    try {
      return new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (e) {
      var n = new Date();
      var m = (n.getUTCHours() * 60 + n.getUTCMinutes() + 300) % 1440;
      return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    }
  }
  function initTime() {
    var els = d.querySelectorAll('[data-localtime]');
    var lines = d.querySelectorAll('[data-localline]');
    if (!els.length && !lines.length) return;
    function up() {
      var t = pkTime();
      each(els, function (el) { el.textContent = t + ' in Pakistan'; el.setAttribute('datetime', t); });
      each(lines, function (el) { el.textContent = 'Now ' + t + ' in Pakistan'; });
    }
    up();
    w.setInterval(up, 20000);
  }

  /* Reveals: one-way, pre-state only for elements fully below the fold at init */
  var pending = [];
  var revealIO = null;
  function reveal(el, instant) {
    if (!el.classList.contains('is-pending')) return;
    if (instant) el.classList.add('is-instant');
    el.classList.add('is-in');
    el.classList.remove('is-pending');
    var i = pending.indexOf(el);
    if (i >= 0) pending.splice(i, 1);
    if (revealIO) revealIO.unobserve(el);
  }
  function initReveals() {
    if (calm() || !hasIO) return;
    var vh = w.innerHeight || h.clientHeight;
    revealIO = new IntersectionObserver(function (entries) {
      var batch = [];
      entries.forEach(function (e) { if (e.isIntersecting) batch.push(e.target); });
      batch.sort(function (a, b) { return a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left; });
      batch.forEach(function (el, k) {
        el.style.setProperty('--rv-i', String(Math.min(k, 6)));
        reveal(el, false);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
    each(d.querySelectorAll('.rv, .rv-lines'), function (el) {
      if (el.closest('.hero')) return;
      var r = el.getBoundingClientRect();
      if (r.top >= vh && r.height > 0) {
        el.classList.add('is-pending');
        pending.push(el);
        revealIO.observe(el);
      }
    });
    onScroll(function () {
      if (!pending.length) return;
      var list = pending.slice();
      for (var i = 0; i < list.length; i += 1) {
        var r = list[i].getBoundingClientRect();
        if (r.bottom < 0) reveal(list[i], true);
      }
    });
    onCalm(function () { pending.slice().forEach(function (el) { reveal(el, true); }); });
  }

  /* Count-ups */
  function fmt(v, dec, suf) { return v.toFixed(dec) + (suf || ''); }
  function runCount(el, delay) {
    var to = parseFloat(el.getAttribute('data-count-to'));
    var from = parseFloat(el.getAttribute('data-count-from') || '0');
    var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var suf = el.getAttribute('data-count-suffix') || '';
    var final = el.getAttribute('data-final') || el.textContent;
    el.setAttribute('data-final', final);
    if (calm() || isNaN(to)) { el.textContent = final; return; }
    el.setAttribute('aria-hidden', 'true');
    el.textContent = fmt(from, dec, suf);
    var t0 = null;
    var done = false;
    function step(t) {
      if (done) return;
      if (t0 === null) t0 = t + (delay || 0);
      var p = clamp((t - t0) / 1200, 0, 1);
      if (calm()) p = 1;
      el.textContent = p >= 1 ? final : fmt(from + (to - from) * easeOutCubic(p), dec, suf);
      if (p >= 1) { done = true; el.removeAttribute('aria-hidden'); ticks.splice(ticks.indexOf(step), 1); }
    }
    addTick(step);
  }
  function initCounts() {
    if (calm() || !hasIO) return;
    var vh = w.innerHeight || h.clientHeight;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); runCount(e.target, 0); }
      });
    }, { threshold: 0.5 });
    each(d.querySelectorAll('[data-count-to]:not([data-count-load])'), function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh) return;
      var from = parseFloat(el.getAttribute('data-count-from') || '0');
      var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
      el.setAttribute('data-final', el.textContent);
      el.textContent = fmt(from, dec, el.getAttribute('data-count-suffix') || '');
      io.observe(el);
    });
    onCalm(function () {
      each(d.querySelectorAll('[data-count-to][data-final]'), function (el) { el.textContent = el.getAttribute('data-final'); el.removeAttribute('aria-hidden'); });
    });
  }

  /* Marquees: stack strips (left to right) */
  var marquees = [];
  function setupStack(st) {
    var vp = st.querySelector('.stack__viewport');
    var belt = st.querySelector('.stack__belt');
    var src = st.querySelector('.stack__track:not([aria-hidden])');
    if (!vp || !belt || !src) return;
    var items = src.children;
    var per = parseFloat(st.getAttribute('data-stack-speed') || '2.8');
    var min = parseFloat(st.getAttribute('data-stack-min') || '24');
    function natural() {
      var cs = w.getComputedStyle(src);
      var gap = parseFloat(cs.columnGap) || 0;
      var sum = 0;
      for (var i = 0; i < items.length; i += 1) sum += items[i].getBoundingClientRect().width;
      return sum + gap * Math.max(0, items.length - 1);
    }
    var clone = null;
    function on() {
      if (clone) return;
      clone = src.cloneNode(true);
      clone.removeAttribute('aria-label');
      clone.setAttribute('aria-hidden', 'true');
      clone.setAttribute('inert', '');
      belt.appendChild(clone);
      st.style.setProperty('--dur', Math.max(min, per * items.length).toFixed(1) + 's');
      st.classList.add('is-marquee');
    }
    function off() {
      if (clone) { belt.removeChild(clone); clone = null; }
      st.classList.remove('is-marquee', 'is-run');
    }
    function check() {
      if (calm()) { off(); return; }
      var vw = vp.clientWidth;
      if (!vw) return;
      if (natural() > vw + 1) on(); else off();
    }
    marquees.push({ check: check, off: off, el: st });
    check();
  }
  var runIO = null;
  function initMarquees() {
    if (calm() || !hasIO) return;
    if (!runIO) {
      runIO = new IntersectionObserver(function (en) {
        en.forEach(function (e) { e.target.classList.toggle('is-run', e.isIntersecting); });
      }, { rootMargin: '40px 0px' });
    }
    each(d.querySelectorAll('[data-stack]'), function (st) {
      if (st.hasAttribute('data-stack-ready')) return;
      st.setAttribute('data-stack-ready', '');
      setupStack(st);
      runIO.observe(st);
    });
    each(d.querySelectorAll('[data-proof]'), function (sec) {
      if (sec.hasAttribute('data-proof-ready')) return;
      sec.setAttribute('data-proof-ready', '');
      var clones = [];
      each(sec.querySelectorAll('.proof__belt'), function (belt) {
        var src = belt.querySelector('.proof__track');
        var clone = src.cloneNode(true);
        clone.removeAttribute('aria-label');
        clone.setAttribute('aria-hidden', 'true');
        clone.setAttribute('inert', '');
        belt.appendChild(clone);
        clones.push(clone);
        belt.style.setProperty('--dur', (7 * src.children.length) + 's');
      });
      sec.classList.add('is-marquee');
      runIO.observe(sec);
      marquees.push({ check: function () {}, off: function () { clones.forEach(function (c) { if (c.parentNode) c.parentNode.removeChild(c); }); sec.classList.remove('is-marquee', 'is-run'); sec.removeAttribute('data-proof-ready'); }, el: sec });
    });
    var tg = d.querySelectorAll('[data-marquee-toggle]');
    each(tg, function (b) {
      b.hidden = false;
      if (b.hasAttribute('data-bound')) return;
      b.setAttribute('data-bound', '');
      b.addEventListener('click', function () {
        var p = !h.classList.contains('marquee-paused');
        h.classList.toggle('marquee-paused', p);
        each(tg, function (x) { x.setAttribute('aria-pressed', String(p)); x.textContent = p ? 'Play' : 'Pause'; });
      });
    });
    var rt = null;
    w.addEventListener('resize', function () {
      if (rt) w.clearTimeout(rt);
      rt = w.setTimeout(function () { marquees.forEach(function (m) { m.check(); }); }, 150);
    });
  }
  onCalm(function () {
    marquees.forEach(function (m) { m.off(); m.el.removeAttribute('data-stack-ready'); });
    marquees = [];
    each(d.querySelectorAll('[data-marquee-toggle]'), function (b) { b.hidden = true; });
  });

  /* Custom cursor and VIEW disc */
  var cursor = null, disc = null;
  var px = -100, py = -100, rx = -100, ry = -100, dx = -100, dy = -100;
  var pointerIn = false, overView = false;
  var cursorTick = null;
  var HOT = 'a, button, summary, [role="tab"], .chip, label, input, select, textarea';
  function viewTarget(el) {
    if (!el || !el.closest) return null;
    return el.closest('a[data-view]');
  }
  function initCursor() {
    if (calm() || !fine() || cursor) return;
    var hasViews = d.querySelector('[data-view]');
    cursor = d.createElement('div');
    cursor.className = 'cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<span class="cursor__ring"><span class="cursor__ring-fill"></span><span class="cursor__ring-in"></span></span><span class="cursor__dot"></span>';
    d.body.appendChild(cursor);
    var ring = cursor.querySelector('.cursor__ring');
    var dot = cursor.querySelector('.cursor__dot');
    if (hasViews && !disc) {
      disc = d.createElement('div');
      disc.className = 'viewdisc';
      disc.setAttribute('aria-hidden', 'true');
      disc.innerHTML = '<span class="viewdisc__in">VIEW</span>';
      d.body.appendChild(disc);
    }
    h.classList.add('has-cursor');
    var lastMove = 0;
    d.addEventListener('pointermove', onMove, { passive: true });
    d.addEventListener('pointerdown', onDown, { passive: true });
    d.addEventListener('pointerup', onUp, { passive: true });
    d.documentElement.addEventListener('pointerleave', onLeave);
    w.addEventListener('blur', onLeave);
    d.addEventListener('keydown', onKey);
    function onMove(e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (!cursor) return;
      h.classList.remove('kbd');
      px = e.clientX; py = e.clientY;
      if (!pointerIn) { rx = px; ry = py; dx = px; dy = py; pointerIn = true; }
      cursor.classList.add('is-on');
      var t = e.target;
      cursor.classList.toggle('is-link', !!(t && t.closest && t.closest(HOT)));
      var v = viewTarget(t);
      overView = !!v;
      cursor.classList.toggle('is-hidden', overView);
      if (disc) disc.classList.toggle('is-on', overView);
      lastMove = 1;
    }
    function onDown() { if (cursor) cursor.classList.add('is-down'); }
    function onUp() { if (cursor) cursor.classList.remove('is-down'); }
    function onLeave() { if (cursor) cursor.classList.remove('is-on'); if (disc) disc.classList.remove('is-on'); pointerIn = false; }
    function onKey(e) { if (e.key === 'Tab') h.classList.add('kbd'); }
    cursorTick = function () {
      if (!cursor) return;
      rx += (px - rx) * 0.16; ry += (py - ry) * 0.16;
      dx += (px - dx) * 0.18; dy += (py - dy) * 0.18;
      dot.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0)';
      ring.style.transform = 'translate3d(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px,0)';
      if (disc) disc.style.transform = 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0)';
    };
    addTick(cursorTick);
    w.addEventListener('scroll', function () {
      if (!cursor || !pointerIn) return;
      var el = d.elementFromPoint(px, py);
      var v = viewTarget(el);
      overView = !!v;
      cursor.classList.toggle('is-hidden', overView);
      if (disc) disc.classList.toggle('is-on', overView);
    }, { passive: true });
    cursor._off = function () {
      d.removeEventListener('pointermove', onMove);
      d.removeEventListener('pointerdown', onDown);
      d.removeEventListener('pointerup', onUp);
      d.removeEventListener('keydown', onKey);
    };
  }
  onCalm(function () {
    if (cursor) { cursor._off(); cursor.parentNode.removeChild(cursor); cursor = null; }
    if (disc) { disc.parentNode.removeChild(disc); disc = null; }
    if (cursorTick) { var i = ticks.indexOf(cursorTick); if (i >= 0) ticks.splice(i, 1); cursorTick = null; }
    h.classList.remove('has-cursor', 'kbd');
  });

  /* Footer letters */
  function initBigname() {
    var wrap = d.querySelector('[data-bigname]');
    if (!wrap || calm()) return;
    var isFine = fine();
    if (isFine) h.classList.add('fine-ok');
    var ls = wrap.querySelectorAll('.bigname__l');
    var st = [];
    each(ls, function (l) { st.push({ l: l, f: l.querySelector('.bigname__f'), t: 0, g: 0, sg: 0, cx: 0, cy: 0 }); });
    var inside = false, mx = 0, my = 0, active = false;
    function measure() { st.forEach(function (s) { var r = s.l.getBoundingClientRect(); s.x0 = r.left; s.x1 = r.right; s.y0 = r.top; s.y1 = r.bottom; }); }
    wrap.addEventListener('pointerenter', function () { inside = true; measure(); active = true; });
    wrap.addEventListener('pointerdown', function (e) { inside = true; mx = e.clientX; my = e.clientY; measure(); active = true; });
    wrap.addEventListener('pointermove', function (e) { inside = true; mx = e.clientX; my = e.clientY; measure(); active = true; });
    wrap.addEventListener('pointerleave', function () { inside = false; });
    wrap.addEventListener('pointercancel', function () { inside = false; });
    var tick = function () {
      if (!active) return;
      if (calm()) { st.forEach(function (s) { s.f.style.opacity = ''; s.l.style.transform = ''; }); active = false; return; }
      var moving = false;
      st.forEach(function (s) {
        /* Only the letter directly under the pointer lights up. */
        s.g = (inside && mx >= s.x0 && mx <= s.x1 && my >= s.y0 && my <= s.y1) ? 1 : 0;
        s.t += (s.g - s.t) * 0.18;
        if (Math.abs(s.g - s.t) > 0.002) moving = true; else s.t = s.g;
        s.f.style.opacity = s.t.toFixed(3);
        s.l.style.transform = s.t > 0.001 ? 'translate3d(0,' + (-6 * s.t).toFixed(3) + '%,0) scale(' + (1 + 0.07 * s.t).toFixed(4) + ')' : '';
      });
      if (!moving && !inside) active = false;
    };
    addTick(tick);
  }

  /* Motion toggle */
  function setToggleText() {
    each(d.querySelectorAll('[data-motion-toggle]'), function (b) {
      var c = calm();
      b.textContent = c ? 'Allow motion' : 'Reduce motion';
      b.setAttribute('aria-pressed', String(c));
    });
  }
  function goCalm() {
    h.classList.add('calm');
    h.classList.remove('is-loading', 'marquee-paused');
    if (lenis) { try { lenis.destroy(); } catch (e) {} lenis = null; }
    h.classList.remove('lenis', 'lenis-smooth');
    calmHandlers.forEach(function (fn) { try { fn(); } catch (e) {} });
  }
  function goMotion() {
    h.classList.remove('calm');
    initLenis();
    initCursor();
    initMarquees();
    initBigname();
    motionHandlers.forEach(function (fn) { try { fn(); } catch (e) {} });
  }
  var motionHandlers = [];
  function initToggle() {
    setToggleText();
    each(d.querySelectorAll('[data-motion-toggle]'), function (b) {
      b.addEventListener('click', function () {
        var c = !calm();
        try { if (c) w.localStorage.setItem('fa-calm', '1'); else w.localStorage.removeItem('fa-calm'); } catch (e) {}
        if (c) goCalm(); else goMotion();
        setToggleText();
      });
    });
  }

  /* View transitions never run under calm */
  w.addEventListener('pageswap', function (e) { if (calm() && e.viewTransition) e.viewTransition.skipTransition(); });
  w.addEventListener('pagereveal', function (e) { if (calm() && e.viewTransition) e.viewTransition.skipTransition(); });

  /* Background glows pause with the tab */
  d.addEventListener('visibilitychange', function () {
    var bg = d.querySelector('.bg');
    if (bg) bg.classList.toggle('is-paused', d.hidden);
  });

  w.FA = {
    calm: calm, fine: fine, desk: function () { return deskMQ.matches; }, addTick: addTick,
    removeTick: function (fn) { var i = ticks.indexOf(fn); if (i >= 0) ticks.splice(i, 1); },
    onCalm: onCalm, onMotion: function (fn) { motionHandlers.push(fn); }, onScroll: onScroll,
    runCount: runCount, scrollToEl: scrollToEl, lenis: function () { return lenis; }, each: each, clamp: clamp, hasIO: hasIO
  };

  initLenis();
  initNav();
  initTime();
  initReveals();
  initCounts();
  initMarquees();
  initCursor();
  initBigname();
  initToggle();
  handleScroll();

  /* Light that follows the pointer inside a figure card */
  d.addEventListener('pointermove', function (e) {
    var c = e.target && e.target.closest ? e.target.closest('.proof__card, [data-glow]') : null;
    if (!c) return;
    var r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
  }, { passive: true });

  /* Page curtain: the destination's name covers the screen, then wipes up on the next page. */
  var NAMES = { index: 'Home', work: 'Work', about: 'About', contact: 'Contact', servemind: 'ServeMind', 'automation-suite': 'Automation suite', 'whatsapp-agent': 'WhatsApp agent', updater: 'Updater', placefy: 'Placefy', svetlacno: 'SvetLacno', 'model-kombat': 'Model Kombat' };
  d.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var href = a.getAttribute('href');
    var m = /^([a-z-]+)\.html$/.exec(href);
    if (!m || !NAMES[m[1]] || h.classList.contains('calm')) return;
    var here = (w.location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
    if (m[1] === here) return;
    e.preventDefault();
    try { sessionStorage.setItem('fa-curtain', NAMES[m[1]]); } catch (x) {}
    h.style.setProperty('--curtain-name', JSON.stringify(NAMES[m[1]]));
    h.classList.remove('curtain-in');
    h.classList.add('curtain-out');
    w.setTimeout(function () { w.location.href = href; }, 420);
  });
  w.addEventListener('pageshow', function (e) { if (e.persisted) h.classList.remove('curtain-out', 'curtain-in'); });
})();

/* Project rows: the picture lifts out of its slot and follows the pointer while the row is hovered. */
(function () {
  'use strict';
  var d = document, w = window, h = d.documentElement;
  var rows = [].slice.call(d.querySelectorAll('.prow[data-view]'));
  if (!rows.length || !w.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var desk = w.matchMedia('(min-width: 1024px)');
  var lift = d.createElement('div');
  lift.className = 'lift'; lift.setAttribute('aria-hidden', 'true');
  lift.innerHTML = '<div class="lift__in"></div><span class="lift__tag">View</span>';
  d.body.appendChild(lift);
  var box = lift.firstChild, cur = null, raf = 0, mx = -1, my = -1, W = 0, H = 0, x = 0, y = 0, tx = 0, ty = 0;
  function draw() {
    var rot = Math.max(-7, Math.min(7, (tx - x) * 0.05));
    lift.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
  }
  function loop() {
    raf = 0;
    if (!cur) return;
    x += (tx - x) * 0.17; y += (ty - y) * 0.17;
    draw();
    if (Math.abs(tx - x) > 0.2 || Math.abs(ty - y) > 0.2) raf = w.requestAnimationFrame(loop);
  }
  function place() {
    tx = mx + 30 + W > w.innerWidth - 12 ? mx - 30 - W : mx + 30;
    ty = Math.max(84, Math.min(w.innerHeight - H - 14, my - H / 2));
    if (!raf) raf = w.requestAnimationFrame(loop);
  }
  function drop() {
    if (cur) cur.classList.remove('is-lifted');
    cur = null; lift.classList.remove('is-on');
  }
  function pick(row) {
    var plate = row.querySelector('.prow__media .plate');
    if (!plate) return drop();
    var r = plate.getBoundingClientRect(), was = cur;
    if (cur) cur.classList.remove('is-lifted');
    cur = row; W = plate.offsetWidth; H = plate.offsetHeight;
    var c = plate.cloneNode(true);
    [].forEach.call(c.querySelectorAll('img'), function (i) { i.loading = 'eager'; });
    box.textContent = ''; box.appendChild(c);
    lift.style.width = W + 'px'; lift.style.height = H + 'px';
    if (!was) { x = r.left; y = r.top; draw(); }
    row.classList.add('is-lifted'); lift.classList.add('is-on');
  }
  function check(el) {
    var row = el && el.closest && desk.matches && !h.classList.contains('calm') ? el.closest('.prow[data-view]') : null;
    if (!row) { if (cur) drop(); return; }
    if (row !== cur) pick(row);
    if (cur) place();
  }
  d.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    mx = e.clientX; my = e.clientY; check(e.target);
  }, { passive: true });
  w.addEventListener('scroll', function () { if (mx >= 0) check(d.elementFromPoint(mx, my)); }, { passive: true });
  h.addEventListener('pointerleave', function () { mx = -1; drop(); });
  w.addEventListener('blur', drop);
  rows.forEach(function (row) {
    row.addEventListener('click', function (e) {
      if (!desk.matches || e.defaultPrevented || e.target.closest('a, button') || String(w.getSelection())) return;
      var a = row.querySelector('.prow__link');
      if (a) a.click();
    });
  });
})();
