/* EN / BM language toggle.
   English stays in the HTML; Malay text is swapped in from window.I18N_MS (js/i18n-ms.js).
   Text with no entry in the dictionary (names, tool names, etc.) stays as written. */
(function () {
  var MS = window.I18N_MS || {};
  var TITLES = window.I18N_TITLES_MS || {};
  var RULES = [[/^(\d+) \/ (\d+) cards flipped$/, '$1 / $2 kad dibalikkan']];
  var originals = new WeakMap(), written = new WeakMap();
  var enTitle = document.title;
  var lang = 'en', applying = false;
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }

  function setNode(node, toMs) {
    if (!originals.has(node)) originals.set(node, node.nodeValue);
    var src = originals.get(node);
    if (!toMs) { if (node.nodeValue !== src) node.nodeValue = src; written.delete(node); return; }
    var key = norm(src), out = MS[key];
    if (out == null) {
      for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(key)) { out = key.replace(RULES[i][0], RULES[i][1]); break; }
    }
    if (out != null) {
      var m = src.match(/^(\s*)[\s\S]*?(\s*)$/);
      node.nodeValue = m[1] + out + m[2];
      written.set(node, node.nodeValue);
    }
  }

  function walk(root, toMs) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        return n.parentNode && !SKIP[n.parentNode.nodeName] && /\S/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var list = [], n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) { setNode(t, toMs); });
  }

  function paintButton() {
    var b = document.getElementById('langBtn');
    if (!b) return;
    b.setAttribute('aria-pressed', lang === 'ms' ? 'true' : 'false');
    b.querySelectorAll('span').forEach(function (s) { s.classList.toggle('on', s.getAttribute('data-l') === lang); });
  }

  function apply(next) {
    lang = next;
    applying = true;
    walk(document.body, lang === 'ms');
    document.documentElement.lang = lang === 'ms' ? 'ms' : 'en';
    document.title = lang === 'ms' && TITLES[enTitle] ? TITLES[enTitle] : enTitle;
    paintButton();
    mo.takeRecords();
    applying = false;
    try { localStorage.setItem('lang', lang); } catch (e) {}
  }

  // Re-translate text the page's own scripts change later (e.g. the flip-card counter)
  var mo = new MutationObserver(function (muts) {
    if (applying || lang !== 'ms') return;
    applying = true;
    muts.forEach(function (m) {
      if (m.type === 'characterData') { if (written.get(m.target) === m.target.nodeValue) return; originals.set(m.target, m.target.nodeValue); setNode(m.target, true); }
      else m.addedNodes.forEach(function (n) {
        if (n.nodeType === 3) { originals.set(n, n.nodeValue); setNode(n, true); }
        else if (n.nodeType === 1) walk(n, true);
      });
    });
    mo.takeRecords();
    applying = false;
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });

  document.addEventListener('DOMContentLoaded', function () { init(); });
  if (document.readyState !== 'loading') init();
  var started = false;
  function init() {
    if (started) return; started = true;
    var btn = document.getElementById('langBtn');
    if (btn) btn.addEventListener('click', function () { apply(lang === 'ms' ? 'en' : 'ms'); });
    var saved = null;
    try { saved = localStorage.getItem('lang'); } catch (e) {}
    paintButton();
    if (saved === 'ms') apply('ms');
  }
})();
