(function () {
  'use strict';
  var d = document, w = window, FA = w.FA;
  if (!FA) return;

  /* Case card spotlight */
  FA.each(d.querySelectorAll('[data-spot]'), function (card) {
    var spot = card.querySelector('.case-card__spot');
    if (!spot) return;
    var tx = 0, ty = 0, x = 0, y = 0, on = false, running = false;
    function tick() {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2;
      spot.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if (!on && Math.abs(tx - x) < 0.5 && Math.abs(ty - y) < 0.5) { FA.removeTick(tick); running = false; }
    }
    card.addEventListener('pointerenter', function (e) {
      if (FA.calm() || !FA.fine() || e.pointerType === 'touch') return;
      var r = card.getBoundingClientRect();
      x = tx = e.clientX - r.left; y = ty = e.clientY - r.top;
      on = true;
      card.classList.add('is-spot');
      if (!running) { running = true; FA.addTick(tick); }
    });
    card.addEventListener('pointermove', function (e) {
      if (!on) return;
      var r = card.getBoundingClientRect();
      tx = e.clientX - r.left; ty = e.clientY - r.top;
    });
    card.addEventListener('pointerleave', function () { on = false; card.classList.remove('is-spot'); });
  });

  /* Expandable rows */
  var rows = d.querySelectorAll('.xrow');
  function setOpen(row, open) {
    row.classList.toggle('is-open', open);
    var b = row.querySelector('.xrow__toggle');
    if (b) {
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', (open ? 'Hide details: ' : 'Show details: ') + b.getAttribute('data-label'));
    }
  }
  FA.each(rows, function (row) {
    var slot = row.querySelector('.xrow__toggle-slot');
    if (!slot) return;
    var b = d.createElement('button');
    b.type = 'button';
    b.className = 'xrow__toggle';
    b.setAttribute('aria-controls', slot.getAttribute('data-toggle-for'));
    b.setAttribute('data-label', slot.getAttribute('data-label'));
    b.innerHTML = '<span class="xrow__toggle-icon" aria-hidden="true"><span class="fill"></span><span class="bar"></span><span class="bar bar-v"></span></span>';
    slot.parentNode.replaceChild(b, slot);
    setOpen(row, false);
    b.addEventListener('click', function () { setOpen(row, !row.classList.contains('is-open')); });
  });

  /* Filters */
  var bar = d.querySelector('[data-filters]');
  var live = d.querySelector('[data-filter-live]');
  if (bar) {
    bar.hidden = false;
    var btns = bar.querySelectorAll('[data-filter]');
    FA.each(btns, function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-filter');
        FA.each(btns, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        var n = 0;
        FA.each(rows, function (row) {
          var cats = (row.getAttribute('data-cat') || '').split(' ');
          var show = f === 'all' || cats.indexOf(f) >= 0;
          var was = row.hidden;
          row.hidden = !show;
          if (show) {
            n += 1;
            if (was) { row.classList.remove('is-shown'); void row.offsetWidth; row.classList.add('is-shown'); }
          }
        });
        if (live) live.textContent = 'Showing ' + n + (n === 1 ? ' project' : ' projects');
      });
    });
  }

  /* Deep link to any row (work.html#belouder, work.html#model-kombat) */
  function openHash() {
    var id = w.location.hash.slice(1);
    if (!id) return;
    try { id = decodeURIComponent(id); } catch (e) {}
    var row = d.getElementById(id);
    if (!row || !row.classList.contains('xrow')) return;
    if (row.hidden && bar) {
      var allBtn = bar.querySelector('[data-filter="all"]');
      if (allBtn) allBtn.click();
    }
    setOpen(row, true);
    w.setTimeout(function () {
      FA.scrollToEl(row);
      try { row.focus({ preventScroll: true }); } catch (e) {}
    }, 60);
  }
  openHash();
  w.addEventListener('hashchange', openHash);
})();

/* Full list: a floating preview of the project follows the pointer while a row is hovered. */
(function () {
  var h = document.documentElement;
  var rows = [].slice.call(document.querySelectorAll('.xrow'));
  if (!rows.length || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var peek = document.createElement('div');
  peek.className = 'peek'; peek.setAttribute('aria-hidden', 'true');
  document.body.appendChild(peek);
  var tx = 0, ty = 0, x = 0, y = 0, on = false, raf = 0, cur = null;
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
  function hide() { on = false; cur = null; peek.classList.remove('is-on'); }
  rows.forEach(function (row) {
    var head = row.querySelector('.xrow__head'), plate = row.querySelector('.plate');
    if (!head || !plate) return;
    head.addEventListener('pointerenter', function (e) {
      if (h.classList.contains('calm')) return;
      var t = row.querySelector('[aria-expanded]');
      if (t && t.getAttribute('aria-expanded') === 'true') return;
      if (cur !== row) {
        peek.textContent = '';
        var c = plate.cloneNode(true); c.classList.remove('plate-small');
        [].forEach.call(c.querySelectorAll('img'), function (i) { i.loading = 'eager'; });
        peek.appendChild(c); cur = row;
      }
      place(e);
      if (!on) { x = tx; y = ty; peek.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; }
      on = true; peek.classList.add('is-on');
    });
    head.addEventListener('pointermove', function (e) { if (on) place(e); });
    head.addEventListener('pointerleave', hide);
    head.addEventListener('click', hide);
  });
  window.addEventListener('scroll', hide, { passive: true });
})();
