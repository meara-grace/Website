/*
 * Candor Toolkit: building blocks for the results reports (styles in report.css).
 * Each tool draws its own report into <div id="tool-report"> when toolkit.js fires
 * "toolkit:results"; these helpers keep all of them looking like one family,
 * on screen and when printed or saved as a PDF.
 * Text passed in as "html" must already be escaped; everything else is escaped here.
 */
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  var PATHS = {
    star: '<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.600l6.3-.8z"/>',
    pin: '<path d="M12 21s7-6.2 7-11.500A7 7 0 0 0 5 9.500C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    party: '<path d="M4 20l4.5-12 7.5 7.500z"/><path d="M14 4.500c1.5 1 1.5 2.5.5 4M19.5 10c-1.5-.8-3-.3-4 .8M19 4.500l.01.01M20.5 15l.01.01"/>',
    loop: '<path d="M4 12a8 8 0 0 1 13.7-5.700L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.7 5.700L4 15.500M4 20v-4.500h4.5"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.500c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>',
    people: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 19.500c.6-3.5 3.2-5.2 6.5-5.200s5.9 1.7 6.5 5.2"/><path d="M15.5 5.200a3.5 3.5 0 0 1 0 6.600M18 14.800c2 .7 3.2 2.3 3.5 4.7"/>',
    bolt: '<path d="M13 2.500L4.5 13.500H11l-1 8 8.5-11H12z"/>',
    drain: '<rect x="2.5" y="7.5" width="16" height="9" rx="2"/><path d="M21.5 10.500v3M6 10.500v3"/>',
    shift: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
    heart: '<path d="M12 20.500S3.5 15.5 3.5 9.300A4.7 4.7 0 0 1 12 6.600a4.7 4.7 0 0 1 8.5 2.700c0 6.2-8.5 11.2-8.5 11.200z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    chat: '<path d="M4 5h16v11H11l-4.5 4v-4H4z"/>',
    bulb: '<path d="M9 17.500h6M10 21h4M12 3a6 6 0 0 0-3.5 10.900c.6.5.8 1.3.9 2.100h5.200c.1-.8.3-1.6.9-2.100A6 6 0 0 0 12 3z"/>',
    key: '<circle cx="8" cy="15.5" r="4.5"/><path d="M11.3 12.300L20 3.500M16.5 7l3 3M14 9.500l2 2"/>',
    hand: '<path d="M4 12.500l4 4L20 5.5"/>',
    chart: '<path d="M4 20V4M4 20h16M8.5 16v-4M13 16V8M17.5 16v-6"/>',
    cal: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10.500h16M8.5 3v4M15.5 3v4"/>',
    trophy: '<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0zM7.5 5.500H4c0 3 1.2 4.7 3.8 5M16.5 5.500H20c0 3-1.2 4.7-3.8 5M12 13.500V17M8.5 20.500h7M9.5 20.500c0-2 1-3.5 2.5-3.500s2.5 1.5 2.5 3.5"/>',
    flag: '<path d="M5.5 21V4M5.5 4.500c4-2 7 2 13 0v9c-6 2-9-2-13 0"/>',
    arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.500a2.5 2.5 0 1 1 3.7 2.200c-.8.5-1.2 1-1.2 1.800M12 16.500l.01.01"/>'
  };
  function icon(name) {
    return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (PATHS[name] || PATHS.star) + '</svg>';
  }

  // The date shown on the report: today, or the day a saved result was finished.
  function reportDate() {
    var when = new Date(), id = new URLSearchParams(location.search).get('run');
    if (id) {
      try {
        (JSON.parse(localStorage.getItem('candor-toolkit:history')) || []).forEach(function (e) {
          if (e.id === id) when = new Date(e.updated || e.created);
        });
      } catch (err) { /* today is fine */ }
    }
    return when.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  }
  function toolName() {
    return document.body.getAttribute('data-title') || (document.querySelector('.ex-head h1') || {}).textContent || '';
  }

  /* Navy banner: the result in one glance, with an optional white panel for a chart. */
  function hero(o) {
    return '<header class="rp-hero' + (o.panel ? ' has-panel' : '') + (o.cls ? ' ' + o.cls : '') + '">' +
      '<div class="rp-brand"><img src="icons/mark-192.png" alt="" width="30" height="30"><b>The Candor Toolkit</b><span>' + esc(toolName()) + '</span><time>' + esc(reportDate()) + '</time></div>' +
      '<div class="rp-hero-main"><div class="rp-hero-text">' +
        '<p class="rp-eyebrow">' + esc(o.eyebrow) + '</p>' +
        '<h2>' + esc(o.title) + '</h2>' +
        (o.sub ? '<p class="rp-sub">' + esc(o.sub) + '</p>' : '') +
        (o.html || '') +
      '</div>' + (o.panel ? '<div class="rp-panel">' + o.panel + '</div>' : '') + '</div></header>';
  }

  function section(title, body, o) {
    o = o || {};
    return '<section class="rp-section' + (o.cls ? ' ' + o.cls : '') + '">' +
      (title ? '<h3 class="rp-title">' + esc(title) + '</h3>' : '') +
      (o.intro ? '<p class="rp-intro">' + esc(o.intro) + '</p>' : '') + body + '</section>';
  }

  /* Row of cards. item: { icon, label, text | html, color: blue|orange|navy|sky, blank } */
  function cards(items, cols) {
    return '<div class="rp-cards c' + (cols || items.length) + '">' + items.map(function (i) {
      var body = i.html || (i.text ? '<p class="rp-say">' + esc(i.text) + '</p>' : '<p class="rp-blank">' + esc(i.blank || 'Not filled in yet') + '</p>');
      return '<article class="rp-card ' + (i.color || 'blue') + '"><h4><span class="rp-ico">' + icon(i.icon) + '</span>' + esc(i.label) + '</h4>' + body + '</article>';
    }).join('') + '</div>';
  }

  /* Numbered takeaways. items are trusted HTML strings. */
  function steps(items) {
    return '<ol class="rp-steps">' + items.map(function (t) { return '<li><div>' + t + '</div></li>'; }).join('') + '</ol>';
  }

  /* Orange "next step" banner. why starts lower case ("to ..."). */
  function next(n) {
    return '<a class="rp-next" href="' + esc(n.href) + '"><span class="rp-ico">' + icon('arrow') + '</span><span><small>Next step</small>Try the <b>' + esc(n.label) + '</b> ' + esc(n.why) + '</span></a>';
  }

  var FREQ = { Never: 0, Rarely: 1, Usually: 2, Always: 3 };
  /* List of statements with a Never–Always meter. rows: [{ text, value }] */
  function answers(title, rows, cls, note) {
    return '<div class="rp-answers ' + (cls || 'blue') + '"><h4>' + esc(title) + (note ? ' <span>' + esc(note) + '</span>' : '') + '</h4>' + rows.map(function (r) {
      var n = FREQ[r.value];
      return '<div class="rp-answer"><p>' + esc(r.text) + '</p><div class="rp-freq"><span class="dots" aria-hidden="true">' +
        [1, 2, 3].map(function (d) { return '<i' + (d <= n ? ' class="on"' : '') + '></i>'; }).join('') + '</span><b>' + esc(r.value || 'Not rated') + '</b></div></div>';
    }).join('') + '</div>';
  }

  /* Navy strip for the one thing to remember. */
  function quote(ic, label, text) {
    return '<div class="rp-quote"><span class="rp-ico">' + icon(ic) + '</span><div><small>' + esc(label) + '</small><p>' + esc(text) + '</p></div></div>';
  }

  /* Labelled score bar. color may also carry "dim". */
  function bar(name, n, of, color) {
    return '<div class="rp-bar ' + color + '"><p>' + esc(name) + '<b>' + n + '<small> / ' + of + '</small></b></p><div><i style="width:' + Math.round(n / of * 100) + '%"></i></div></div>';
  }

  /* Donut chart. parts: [{ n, color }] */
  function donut(parts, big, small) {
    var total = parts.reduce(function (s, p) { return s + p.n; }, 0) || 1, at = 0, C = 2 * Math.PI * 42;
    return '<svg class="rp-donut" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="42" fill="none" stroke="#e9ecf6" stroke-width="20"/>' +
      parts.map(function (p) {
        if (!p.n) return '';
        var len = p.n / total * C, gap = p.n === total ? 0 : 2.5;
        var s = '<circle cx="60" cy="60" r="42" fill="none" stroke="' + p.color + '" stroke-width="20" stroke-dasharray="' + Math.max(len - gap, 1).toFixed(2) + ' ' + C.toFixed(2) + '" stroke-dashoffset="' + (-at).toFixed(2) + '" transform="rotate(-90 60 60)"/>';
        at += len;
        return s;
      }).join('') +
      '<text x="60" y="63" text-anchor="middle" class="big">' + esc(big) + '</text><text x="60" y="76" text-anchor="middle" class="small">' + esc(small) + '</text></svg>';
  }

  function draw(html) { document.getElementById('tool-report').innerHTML = html; }

  window.CandorReport = { esc: esc, icon: icon, hero: hero, section: section, cards: cards, steps: steps, next: next, answers: answers, quote: quote, bar: bar, donut: donut, draw: draw };
})();
