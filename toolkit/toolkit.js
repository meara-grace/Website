/*
 * Candor Toolkit — shared step-by-step exercise engine.
 *
 * Markup contract (see one-word.html):
 *   <body data-tool="one-word">
 *   <header class="ex-head"><h1>Tool name</h1>       title in My results (or <body data-title="...">)
 *   <section class="step" data-title="...">  one per screen; the last has data-summary
 *     <textarea|input data-field="key" data-label="Question text">
 *     <div data-field="key" data-choice data-label="..."> with radio inputs inside
 *   <div class="progress"></div> <p class="step-count"></p>
 *   <button id="back"> <button id="next">
 *   <div id="summary"></div>          filled with every answer, grouped by step title
 *   <span data-bind="key"></span>      shows one answer (e.g. the chosen word)
 *   <button data-action="print"> <button data-action="restart">
 *   [data-headline]                    one-line result shown in My results. A finished
 *                                      result is saved only when this element exists, so
 *                                      quizzes render it only once every question is answered.
 *
 * Pages can build their own results by listening for the "toolkit:results"
 * event on document; event.detail is { key: answer } for every field.
 *
 * Saving (this browser only, localStorage; nothing is sent anywhere):
 *   candor-toolkit:<tool>     answers in progress, the current step and a run id
 *   candor-toolkit:history    finished results, one entry per run (see results.html)
 * Reaching the results again after editing updates the same run; Start over begins a new one.
 * <tool>.html?run=<id> shows a saved result read-only, without touching work in progress.
 */
(function () {
  var tool = document.body.getAttribute('data-tool');
  var KEY = 'candor-toolkit:' + tool;
  var HKEY = 'candor-toolkit:history';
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
  function newRun() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function read(k, fallback) {
    try { return JSON.parse(localStorage.getItem(k)) || fallback; } catch (e) { return fallback; }
  }
  function write(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: fine */ }
  }

  // Viewing a saved result? (results.html links to tool.html?run=<id>)
  var viewId = new URLSearchParams(location.search).get('run');
  var viewing = viewId ? read(HKEY, []).filter(function (e) { return e.id === viewId && e.tool === tool; })[0] : null;

  var saved = viewing ? { answers: viewing.answers } : read(KEY, {});
  var run = (!viewing && saved.run) || newRun();

  function save() {
    if (viewing) return;
    var data = { step: current, run: run, answers: {} };
    fields.forEach(function (f) { data.answers[f.getAttribute('data-field')] = val(f); });
    write(KEY, data);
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

  // Store (or update) this run in the history once the page has drawn its result.
  function record() {
    var note = document.getElementById('saved-to');
    if (viewing) return;
    var a = answers();
    var any = Object.keys(a).some(function (k) { return a[k]; });
    var head = document.querySelector('.step[data-summary] [data-headline]');
    if (note) note.hidden = true;
    if (!any || !head) return;
    var hist = read(HKEY, []);
    var now = Date.now();
    var entry = hist.filter(function (e) { return e.id === run; })[0];
    if (!entry) { entry = { id: run, tool: tool, created: now }; hist.unshift(entry); }
    entry.title = document.body.getAttribute('data-title') || (document.querySelector('.ex-head h1') || {}).textContent || tool;
    entry.headline = head.textContent.replace(/\s+/g, ' ').trim();
    entry.updated = now;
    entry.answers = a;
    write(HKEY, hist.slice(0, 200));
    if (!note) {
      note = document.createElement('p');
      note.id = 'saved-to';
      note.className = 'saved-to';
      note.innerHTML = '✓ Saved to <a class="text-link" href="results.html">My results</a> on this device.';
      var actions = document.querySelector('.step[data-summary] .done-actions');
      if (actions) actions.parentNode.insertBefore(note, actions.nextSibling);
    }
    note.hidden = false;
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
    var fire = function () {
      document.dispatchEvent(new CustomEvent('toolkit:results', { detail: answers() }));
      record();
    };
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

  // Restore answers (saved progress, or the saved result being viewed)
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
      if (a === 'restart' && window.confirm('Start over with a blank exercise? Your finished results stay in My results.')) {
        fields.forEach(function (f) { setVal(f, ''); });
        try { localStorage.removeItem(KEY); } catch (e) {}
        run = newRun();
        show(0, true);
      }
    });
  });

  if (viewing) {
    // Read-only view of a saved result
    document.body.classList.add('viewing');
    fields.forEach(function (f) {
      Array.prototype.forEach.call(f.matches('input, textarea') ? [f] : f.querySelectorAll('input'), function (i) { i.disabled = true; });
    });
    var when = new Date(viewing.updated || viewing.created).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    var banner = document.createElement('div');
    banner.className = 'view-banner';
    banner.innerHTML = '<p>Your saved result from <strong>' + esc(when) + '</strong></p>' +
      '<p><a class="text-link" href="results.html">← My results</a> <a class="text-link" href="' + esc(tool) + '.html">Do this exercise again</a></p>';
    var main = document.querySelector('main .narrow');
    main.insertBefore(banner, main.firstChild);
    show(steps.length - 1, false);
  } else {
    show(typeof saved.step === 'number' ? saved.step : 0, false);
  }
})();
