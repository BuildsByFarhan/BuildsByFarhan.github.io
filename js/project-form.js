/* Project form: writes the message in the page; the visitor sends it from WhatsApp or email. */
(function () {
  'use strict';
  var f = document.querySelector('[data-pf]');
  if (!f) return;
  var q = function (s) { return document.querySelector(s); };
  var msg = q('[data-msg]'), wa = q('[data-wa]'), ml = q('[data-ml]'), cp = q('[data-cp]'), note = q('[data-pfnote]'), err = q('#pf-err');
  var what = f.elements.what;
  function val(n) { return String(f.elements[n].value || '').trim(); }
  function types() { return [].slice.call(f.querySelectorAll('[name=type]:checked')).map(function (i) { return i.value; }); }
  function text() {
    var L = ['Hi Farhan' + (val('name') ? ', this is ' + val('name') : '') + '.'];
    var t = types();
    L.push(t.length ? "It's about: " + t.join(', ') + '.' : 'I have a project in mind.');
    if (val('what')) L.push('What I want to happen: ' + val('what'));
    if (val('human')) L.push('Always ask me before: ' + val('human'));
    L.push('When: ' + val('when'));
    if (val('budget')) L.push('Budget: ' + val('budget'));
    return L.join('\n');
  }
  function update() {
    var m = text(), e = encodeURIComponent(m);
    msg.textContent = m;
    wa.href = 'https://wa.me/923140949649?text=' + e;
    ml.href = 'mailto:farhan.the.dev32@gmail.com?subject=' + encodeURIComponent('A project for you') + '&body=' + encodeURIComponent(m.replace(/\n/g, '\r\n'));
    if (val('what')) { err.textContent = ''; what.removeAttribute('aria-invalid'); }
  }
  function ok(e) {
    if (val('what')) return true;
    e.preventDefault();
    err.textContent = 'Add a sentence about what you want to happen, then send.';
    what.setAttribute('aria-invalid', 'true');
    what.focus();
    return false;
  }
  f.addEventListener('input', update);
  f.addEventListener('change', update);
  f.addEventListener('submit', function (e) { e.preventDefault(); if (ok(e)) wa.focus(); });
  wa.addEventListener('click', ok);
  ml.addEventListener('click', ok);
  cp.addEventListener('click', function (e) {
    if (!ok(e)) return;
    function good() { note.textContent = 'Copied. Paste it into any app and send it to me.'; }
    function bad() {
      var r = document.createRange(); r.selectNodeContents(msg);
      var s = getSelection(); s.removeAllRanges(); s.addRange(r);
      note.textContent = 'The message is selected. Copy it with your keyboard or the menu.';
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text()).then(good, bad); else bad();
  });
  try { var idea = sessionStorage.getItem('fa-idea'); if (idea) { what.value = idea; sessionStorage.removeItem('fa-idea'); } } catch (e) {}
  update();
})();
