(function () {
  'use strict';
  var d = document, w = window, h = d.documentElement, FA = w.FA;
  if (!FA) return;

  /* Tabs */
  (function tabs() {
    var nav = d.querySelector('[data-tabs]');
    if (!nav) return;
    var list = nav.querySelector('.tabs__list');
    var ink = nav.querySelector('.tabs__ink');
    var tabs = Array.prototype.slice.call(nav.querySelectorAll('.tabs__tab'));
    var panels = tabs.map(function (t) { return d.getElementById(t.getAttribute('href').slice(1)); });
    list.setAttribute('role', 'tablist');
    FA.each(list.children, function (li) { li.setAttribute('role', 'presentation'); });
    tabs.forEach(function (t, i) {
      var p = panels[i];
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', p.id);
      p.setAttribute('role', 'tabpanel');
      p.setAttribute('aria-labelledby', t.id);
      p.setAttribute('tabindex', '0');
    });
    h.classList.add('has-tabs');
    var cur = -1;
    function placeInk() {
      if (!ink || cur < 0) return;
      var t = tabs[cur];
      var lr = nav.getBoundingClientRect();
      var r = t.getBoundingClientRect();
      ink.style.transform = 'translate3d(' + (r.left - lr.left).toFixed(1) + 'px,0,0) scaleX(' + (r.width / 100).toFixed(4) + ')';
    }
    function select(i, focus, user) {
      if (i === cur) { if (focus) tabs[i].focus(); return; }
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.setAttribute('tabindex', on ? '0' : '-1');
        panels[k].classList.toggle('is-active', on);
        panels[k].hidden = !on;
        panels[k].classList.remove('is-entering');
      });
      if (user && !FA.calm()) { void panels[i].offsetWidth; panels[i].classList.add('is-entering'); }
      cur = i;
      var tl = tabs[i].offsetLeft - (list.clientWidth - tabs[i].offsetWidth) / 2;
      list.scrollLeft = Math.max(0, tl);
      placeInk();
      if (focus) tabs[i].focus();
      if (user && w.history && w.history.replaceState) w.history.replaceState(null, '', '#' + panels[i].id);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function (e) { e.preventDefault(); select(i, false, true); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, j = -1;
        if (k === 'ArrowRight') j = (i + 1) % n;
        else if (k === 'ArrowLeft') j = (i + n - 1) % n;
        else if (k === 'Home') j = 0;
        else if (k === 'End') j = n - 1;
        if (j >= 0) { e.preventDefault(); select(j, true, true); }
      });
    });
    list.addEventListener('scroll', placeInk, { passive: true });
    var start = 0;
    var hash = w.location.hash.slice(1);
    panels.forEach(function (p, i) { if (p.id === hash) start = i; });
    select(start, false, false);
    w.requestAnimationFrame(function () { w.requestAnimationFrame(function () { if (ink) ink.classList.add('is-ready'); }); });
    w.addEventListener('resize', function () { if (ink) ink.classList.remove('is-ready'); placeInk(); w.requestAnimationFrame(function () { if (ink) ink.classList.add('is-ready'); }); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(placeInk);
    if (hash && start >= 0 && panels[start].id === hash) {
      w.setTimeout(function () { FA.scrollToEl(nav); }, 50);
    }
    w.addEventListener('hashchange', function () {
      var hs = w.location.hash.slice(1);
      panels.forEach(function (p, i) { if (p.id === hs) { select(i, false, false); FA.scrollToEl(nav); } });
    });
  })();

  /* Console replay of the 13 Nov run */
  (function consoleRun() {
    var box = d.querySelector('[data-console]');
    if (!box) return;
    var btn = box.querySelector('[data-console-btn]');
    var live = box.querySelector('[data-console-live]');
    var steps = box.querySelectorAll('.cstep');
    var fill = box.querySelector('.console__rail-fill');
    var result = box.querySelector('.console__result');
    var names = Array.prototype.map.call(steps, function (s) { return s.querySelector('.cstep__name').textContent; });
    var RESULT = 'Run complete: 5 trips, 35 scheduled posts, 0 errors.';
    var running = false;
    var timers = [];
    btn.hidden = false;
    function say(m) { live.textContent = ''; w.setTimeout(function () { live.textContent = m; }, 40); }
    function state(s, st) {
      s.classList.remove('is-done', 'is-queued', 'is-running', 'is-ticked');
      s.classList.add('is-' + st);
      s.querySelector('.cstep__state').textContent = st === 'done' ? 'Done' : st === 'queued' ? 'Queued' : 'Running';
    }
    function rail(p, anim) {
      fill.classList.toggle('is-anim', !!anim);
      fill.style.transform = 'scaleX(' + p + ')';
    }
    function finish() {
      timers.forEach(w.clearTimeout); timers = [];
      FA.each(steps, function (s) { state(s, 'done'); });
      rail(1, false);
      result.classList.add('is-swept');
      running = false;
      btn.removeAttribute('aria-disabled');
      btn.textContent = 'Replay run';
    }
    function run() {
      if (running) return;
      if (FA.calm()) { finish(); say(RESULT); return; }
      running = true;
      btn.setAttribute('aria-disabled', 'true');
      FA.each(steps, function (s) { state(s, 'queued'); });
      result.classList.remove('is-swept');
      rail(0, false);
      say('Replaying the 13 Nov run.');
      var t = 350;
      FA.each(steps, function (s, i) {
        timers.push(w.setTimeout(function () { state(s, 'running'); }, t));
        timers.push(w.setTimeout(function () {
          state(s, 'done');
          s.classList.add('is-ticked');
          rail((i + 1) / steps.length, true);
          say('Step ' + (i + 1) + ' of ' + steps.length + ' done: ' + names[i] + '.');
        }, t + 380));
        t += 420;
      });
      timers.push(w.setTimeout(function () {
        result.classList.add('is-swept');
        say(RESULT);
        running = false;
        timers = [];
        btn.removeAttribute('aria-disabled');
        btn.textContent = 'Replay run';
      }, t + 120));
    }
    btn.addEventListener('click', function (e) { e.preventDefault(); run(); });
    FA.onCalm(function () { if (running) finish(); });
    result.classList.add('is-swept');
    if (FA.hasIO && !FA.calm()) {
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io.disconnect();
        btn.classList.add('is-pulse');
        w.setTimeout(function () { btn.classList.remove('is-pulse'); }, 950);
      }, { threshold: 0.5 });
      io.observe(box);
    }
  })();
})();
