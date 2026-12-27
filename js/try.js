/* "Pick a job": seven sample jobs. Choosing one replays its steps, then the visitor approves the result. */
(function () {
  'use strict';
  var root = document.querySelector('[data-try]');
  if (!root) return;
  var h = document.documentElement;
  var all = function (s, el) { return [].slice.call((el || root).querySelectorAll(s)); };
  var foot = root.querySelector('[data-foot]'), out = root.querySelector('[data-out]'), ok = root.querySelector('[data-approve]');
  var own = root.querySelector('[data-own]');
  var timers = [], cur = '0', approved = {};
  var full = root.querySelector('[data-full]');
  var ASK = out.textContent;
  root.classList.add('is-ready');

  function panel() { return root.querySelector('[data-panel="' + cur + '"]'); }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function settle() {
    var p = panel();
    p.classList.remove('is-running');
    all('.job__steps li', p).forEach(function (li) { li.className = 'is-done'; });
    p.classList.toggle('is-approved', !!approved[cur]);
    full.disabled = false; ok.disabled = !!approved[cur];
    ok.textContent = approved[cur] ? 'Approved' : 'Approve';
    out.textContent = approved[cur] ? 'Done. Next time it only needs that one click from you.' : ASK;
  }
  function show(k) {
    timers.forEach(clearTimeout); timers = [];
    cur = k;
    all('[data-panel]').forEach(function (p) { p.classList.remove('is-running'); p.classList.toggle('is-on', p.getAttribute('data-panel') === k); });
    all('[data-job]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-job') === k)); });
    foot.hidden = k === 'own';
    if (k === 'own') return;
    if (h.classList.contains('calm') || approved[k]) { settle(); return; }
    var p = panel(), li = all('.job__steps li', p);
    p.classList.remove('is-approved'); p.classList.add('is-running');
    full.disabled = true; ok.disabled = true; ok.textContent = 'Approve'; out.textContent = 'Working on it.';
    li.forEach(function (x) { x.className = ''; });
    li.forEach(function (x, i) {
      later(function () { if (i) li[i - 1].className = 'is-done'; x.className = 'is-now'; }, i * 420);
    });
    later(settle, li.length * 420);
  }
  all('[data-job]').forEach(function (b) { b.addEventListener('click', function () {
    show(b.getAttribute('data-job'));
    var desk = root.querySelector('.jobs__desk'), r = desk.getBoundingClientRect();
    if (window.innerWidth < 900 && r.top > window.innerHeight * 0.45) window.scrollTo({ top: r.top + window.scrollY - 90, behavior: h.classList.contains('calm') ? 'auto' : 'smooth' });
  }); });
  ok.addEventListener('click', function () { approved[cur] = true; settle(); });
  /* Full screen: the same piece, moved into a dialog and back */
  var dlg = root.querySelector('[data-show]'), home = null;
  if (dlg && dlg.showModal) {
    full.addEventListener('click', function () {
      home = panel().querySelector('.job__paper');
      dlg.appendChild(home.querySelector('.scr'));
      dlg.showModal(); h.classList.add('is-showing');
    });
    dlg.addEventListener('close', function () { h.classList.remove('is-showing'); home.insertBefore(dlg.querySelector('.scr'), home.firstChild); full.focus({ preventScroll: true }); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.hasAttribute('data-close')) dlg.close(); });
  } else full.hidden = true;
  own.addEventListener('submit', function (e) {
    e.preventDefault();
    try { sessionStorage.setItem('fa-idea', own.querySelector('textarea').value.trim()); } catch (x) {}
    location.href = 'contact.html';
  });
})();
