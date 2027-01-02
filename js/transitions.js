/* Section transitions: every one follows the scroll position, so it plays forward, pauses and rewinds with the reader.
   In the HTML, a section picks its transition with a class: t-sheet, t-iris, t-light or t-frame. */
(function () {
  'use strict';
  var d = document, w = window, h = d.documentElement, FA = w.FA;
  if (!FA || !d.querySelector('main')) return;
  var clamp = FA.clamp, all = function (s) { return Array.prototype.slice.call(d.querySelectorAll(s)); };
  var layers = [], jobs = [], lifted = [], hero = null, foot = null, on = false;

  function inOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  /* 0 when the element's top is `a` screens down, 1 when it reaches `b` */
  function prog(top, a, b, vh) { return clamp((a * vh - top) / ((a - b) * vh), 0, 1); }
  function scale(el, axis, v) { el.style.transform = axis + '(' + v.toFixed(4) + ')'; }
  function layer(host, cls, n) {
    var el = d.createElement('div');
    el.className = 'tr ' + cls;
    el.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < (n || 0); i += 1) el.appendChild(d.createElement('i'));
    host.insertBefore(el, host.firstChild);
    layers.push(el);
    return el;
  }
  function lift(el) { if (el && !el.classList.contains('tr-lift')) { el.classList.add('tr-lift'); lifted.push(el); } }

  function sheet(host) {
    hero = d.querySelector('main > section');
    if (!hero || hero === host) { hero = null; return; }
    hero.classList.add('tr-hero');
    jobs.push(function (vh, y) {
      /* the first screen only starts to sink once its last line has been on screen */
      var over = y - Math.max(0, hero.offsetHeight - vh);
      if (over > vh * 1.5) return;
      over = Math.max(0, over);
      hero.style.transform = over ? 'translate3d(0,' + (over * 0.34).toFixed(1) + 'px,0) scale(' + (1 - 0.07 * clamp(over / vh, 0, 1)).toFixed(4) + ')' : '';
    });
  }
  function iris(host) {
    var c = layer(host, 'tr-iris', 2).children;
    lift(host.previousElementSibling);
    jobs.push(function (vh) {
      var t = host.getBoundingClientRect().top;
      if (t > vh * 1.3 || t < -vh * 1.5) return;
      var p = prog(t, 0.82, -0.06, vh);
      scale(c[0], 'scale', inOut(clamp(p / 0.82, 0, 1)) * 1.6);
      scale(c[1], 'scale', inOut(clamp((p - 0.30) / 0.70, 0, 1)) * 1.6);
    });
  }
  function light(host) {
    var small = w.innerWidth < 768, cols = small ? 10 : 14;
    var sky = layer(host, 'tr-sky', cols * 2).children, arc = layer(host, 'tr-arc', 2).children;
    layer(host, 'tr-fade');
    lift(host.nextElementSibling);
    if (host.nextElementSibling) host.nextElementSibling.style.zIndex = '2';
    FA.each(sky, function (c, k) {
      c.style.left = (100 / cols * (k % cols)) + '%';
      c.style.width = 'calc(' + (100 / cols) + '% + 1px)';
      c.style.background = k < cols ? '#0B8A55' : '#EEFFF6';
    });
    jobs.push(function (vh) {
      var r = host.getBoundingClientRect(), p, i;
      if (r.top < vh * 2 && r.top > -vh) {
        /* a wave that starts in the middle and runs to both sides; green first, light right behind it */
        p = prog(r.top, small ? 1.22 : 1.34, 0.56, vh);
        for (i = 0; i < sky.length; i += 1) {
          var away = Math.abs(i % cols - (cols - 1) / 2) / (cols / 2);
          scale(sky[i], 'scaleY', inOut(clamp((p - away * 0.3 - (i < cols ? 0 : 0.14)) / 0.56, 0, 1)));
        }
      }
      if (r.bottom < vh * 1.6 && r.bottom > -vh) {
        p = prog(r.bottom, 1.15, 0.1, vh);
        scale(arc[0], 'scaleY', Math.sin(clamp(p * 1.35, 0, 1) * Math.PI * 0.5));
        scale(arc[1], 'scaleY', Math.sin(p * Math.PI * 0.5) * 0.93);
      }
    });
  }
  function frame(host) {
    var f = layer(host, 'tr-frame');
    jobs.push(function (vh) {
      var r = host.getBoundingClientRect();
      if (r.top > vh * 1.2 || r.bottom < -vh * 0.2) return;
      var a = inOut(prog(r.top, 0.95, 0.12, vh)), b = inOut(clamp((r.bottom - vh * 0.15) / (vh * 0.75), 0, 1));
      var ra = ((1 - a) * 56).toFixed(1) + 'px ', rb = ((1 - b) * 56).toFixed(1) + 'px ';
      f.style.clipPath = 'inset(0 ' + ((1 - Math.min(a, b)) * (w.innerWidth < 768 ? 6 : 13)).toFixed(2) + '% round ' + ra + ra + rb + rb + ')';
    });
  }
  function uncover(el) {
    foot = el;
    lift(d.querySelector('main').lastElementChild);
    jobs.push(function (vh) {
      var r = foot.getBoundingClientRect(), size = Math.min(r.height, vh);
      if (r.top > vh * 1.2) return;
      var move = -(1 - clamp((vh - r.top) / size, 0, 1)) * size * 0.42;
      FA.each(foot.children, function (k) { k.style.transform = move ? 'translate3d(0,' + move.toFixed(1) + 'px,0)' : ''; });
    });
  }

  function update() {
    if (!on) return;
    var vh = w.innerHeight, y = w.scrollY || 0;
    for (var i = 0; i < jobs.length; i += 1) jobs[i](vh, y);
  }
  function start() {
    if (on || FA.calm()) return;
    on = true;
    h.classList.add('tr-on');
    all('.t-sheet').forEach(sheet);
    all('.t-iris').forEach(iris);
    all('.t-light').forEach(light);
    all('.t-frame').forEach(frame);
    all('.site-footer').forEach(uncover);
    update();
  }
  function stop() {
    if (!on) return;
    on = false;
    h.classList.remove('tr-on');
    layers.forEach(function (l) { l.remove(); });
    lifted.forEach(function (l) { l.classList.remove('tr-lift'); l.style.zIndex = ''; });
    if (hero) { hero.style.transform = ''; hero.classList.remove('tr-hero'); }
    if (foot) FA.each(foot.children, function (k) { k.style.transform = ''; });
    layers = []; jobs = []; lifted = []; hero = foot = null;
  }
  FA.onScroll(update);
  w.addEventListener('resize', update);
  FA.onCalm(stop);
  FA.onMotion(start);
  start();
})();
