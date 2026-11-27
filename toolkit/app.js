/*
 * Candor Toolkit: offline support + "add to phone / computer" button.
 * Any element with [data-install] becomes an install button. It is hidden
 * when the toolkit is already running as an installed app.
 */
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support is a bonus */ });
    });
  }

  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (standalone) document.documentElement.classList.add('is-app');

  var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-install]'));
  if (!buttons.length) return;
  if (standalone) { buttons.forEach(function (b) { b.hidden = true; }); return; }

  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    buttons.forEach(function (b) { b.hidden = true; });
  });

  var ua = navigator.userAgent;
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var firefox = /Firefox|FxiOS/.test(ua);
  var macSafari = /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua) && !ios;

  function steps() {
    if (ios) return [
      'Tap the <strong>Share</strong> button <span class="glyph" aria-hidden="true">⬆︎</span> in your browser’s toolbar.',
      'Scroll down and tap <strong>Add to Home Screen</strong>.',
      'Tap <strong>Add</strong>. The Candor Toolkit icon will appear on your home screen.'
    ];
    if (android) return [
      'Open your browser menu <span class="glyph" aria-hidden="true">⋮</span>.',
      'Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.',
      'Confirm, and the Candor Toolkit icon will appear with your apps.'
    ];
    if (macSafari) return [
      'In the menu bar, choose <strong>File</strong> → <strong>Add to Dock</strong>.',
      'Click <strong>Add</strong>. The toolkit opens from your Dock like any app.'
    ];
    if (firefox) return [
      'Firefox on computers can’t install web apps, but you can bookmark this page (Ctrl+D or ⌘D).',
      'Or open this page in Chrome, Edge, or Safari to add it as an app.'
    ];
    return [
      'Look for the <strong>install</strong> icon at the right end of your address bar, or open the browser menu.',
      'Choose <strong>Install The Candor Toolkit</strong> (sometimes under “Cast, save, and share” or “Apps”).',
      'It will open in its own window and appear with your other apps.'
    ];
  }

  var dialog = document.getElementById('install-help');
  function showHelp() {
    if (!dialog) return;
    dialog.querySelector('ol').innerHTML = steps().map(function (s) { return '<li>' + s + '</li>'; }).join('');
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  }
  if (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog || e.target.hasAttribute('data-close')) dialog.close ? dialog.close() : dialog.removeAttribute('open');
    });
  }

  buttons.forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      if (deferred) {
        deferred.prompt();
        deferred.userChoice.finally(function () { deferred = null; });
      } else {
        showHelp();
      }
    });
  });
})();
