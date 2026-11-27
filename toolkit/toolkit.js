/*
 * Candor Toolkit — shared step-by-step exercise engine.
 *
 * Markup contract (see one-word.html):
 *   <body data-tool="one-word">
 *   <section class="step" data-title="...">  one per screen; the last has data-summary
 *     <textarea|input data-field="key" data-label="Question text">
 *     <div data-field="key" data-choice data-label="..."> with radio inputs inside
 *   <div class="progress"></div> <p class="step-count"></p>
 *   <button id="back"> <button id="next">
 *   <div id="summary"></div>          filled with every answer, grouped by step title
 *   <span data-bind="key"></span>      shows one answer (e.g. the chosen word)
 *   <button data-action="print"> <button data-action="restart">
 *
 * Pages can build their own results by listening for the "toolkit:results"
 * event on document; event.detail is { key: answer } for every field.
 *
 * Answers are saved only in this browser (localStorage). Nothing is sent anywhere.
 */
(function () {
  var tool = document.body.getAttribute('data-tool');
  var KEY = 'candor-toolkit:' + tool;
  var steps = Array.prototype.slice.call(document.querySelectorAll('.step'));
  var fields = Array.prototype.slice.call(document.querySelectorAll('[data-field]'));
  var back = document.getElementById('back');
  var next = document.getElementById('next');
  var progress = document.querySelector('.progress');
  var count = document.querySelector('.step-count');
  var current = 0;

  function isChoice(f) { return f.hasAttribute('data-choice'); }
  function val(f) {
    if (isChoice(f)) {
      var c = f.querySelector('input:checked');
      return c ? c.value : '';
    }
    return f.value;
  }
  function setVal(f, v) {
    if (isChoice(f)) {
      Array.prototype.forEach.call(f.querySelectorAll('input'), function (i) { i.checked = i.value === v; });
    } else {
      f.value = v;
    }
  }
  function answers() {
    var a = {};
    fields.forEach(function (f) { a[f.getAttribute('data-field')] = val(f).trim(); });
    return a;
  }

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function save() {
    var data = { step: current, answers: {} };
    fields.forEach(function (f) { data.answers[f.getAttribute('data-field')] = val(f); });
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: fine */ }
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  window.CandorToolkit = { esc: esc };

  function bindAll() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-bind]'), function (el) {
      var f = document.querySelector('[data-field="' + el.getAttribute('data-bind') + '"]');
      el.textContent = (f && val(f).trim()) || el.getAttribute('data-empty') || '';
    });
  }

  function renderSummary() {
    var box = document.getElementById('summary');
    if (box) {
      var html = '';
      steps.forEach(function (step) {
        var own = step.querySelectorAll('[data-field]');
        if (!own.length) return;
        html += '<h3>' + esc(step.getAttribute('data-title') || '') + '</h3><dl>';
        Array.prototype.forEach.call(own, function (f) {
          var v = val(f).trim();
          html += '<dt>' + esc(f.getAttribute('data-label')) + '</dt>' +
                  (v ? '<dd>' + esc(v) + '</dd>' : '<dd class="empty">Left blank</dd>');
        });
        html += '</dl>';
      });
      box.innerHTML = html;
    }
    // Wait for the whole page to parse so scripts placed after toolkit.js are
    // listening, even when the page reopens straight onto the results step.
    var fire = function () { document.dispatchEvent(new CustomEvent('toolkit:results', { detail: answers() })); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fire, { once: true });
    else fire();
  }

  function show(i, focus) {
    current = Math.max(0, Math.min(i, steps.length - 1));
    steps.forEach(function (s, n) {
      s.classList.toggle('active', n === current);
      s.classList.toggle('enter', !!focus && n === current); // fade only on user navigation
    });
    var last = current === steps.length - 1;
    back.hidden = current === 0;
    next.hidden = last;
    next.textContent = current === steps.length - 2 ? 'See my results' : (current === 0 ? 'Begin' : 'Next');
    if (progress) {
      progress.innerHTML = steps.map(function (_, n) {
        return '<span class="' + (n <= current ? 'done' : '') + '"></span>';
      }).join('');
    }
    if (count) count.textContent = last ? 'Your results' : 'Step ' + (current + 1) + ' of ' + (steps.length - 1);
    bindAll();
    if (last) renderSummary();
    save();
    if (focus) {
      window.scrollTo({ top: document.querySelector('main').offsetTop - 8, behavior: 'smooth' });
      var first = steps[current].querySelector('[data-field]');
      if (first && isChoice(first)) first = first.querySelector('input');
      if (first && window.matchMedia('(min-width: 761px)').matches) first.focus({ preventScroll: true });
    }
  }

  // Restore saved answers
  var saved = load();
  fields.forEach(function (f) {
    var v = saved.answers && saved.answers[f.getAttribute('data-field')];
    if (typeof v === 'string') setVal(f, v);
    f.addEventListener('input', save);
    f.addEventListener('change', save);
  });

  back.addEventListener('click', function () { show(current - 1, true); });
  next.addEventListener('click', function () { show(current + 1, true); });

  Array.prototype.forEach.call(document.querySelectorAll('[data-action]'), function (b) {
    b.addEventListener('click', function () {
      var a = b.getAttribute('data-action');
      if (a === 'print') window.print();
      if (a === 'restart' && window.confirm('Clear your answers and start over?')) {
        fields.forEach(function (f) { setVal(f, ''); });
        try { localStorage.removeItem(KEY); } catch (e) {}
        show(0, true);
      }
    });
  });

  show(typeof saved.step === 'number' ? saved.step : 0, false);
})();
