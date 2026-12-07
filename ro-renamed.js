// ro-renamed.js: one line under the header for a visitor whom an old crads-ai.com
// address sent here. vercel.json adds ?from=crads-ai to those redirects; this takes
// the marker back out of the address and shows the line once per browser. Loaded on
// every Restless Optimism page (make-live.py and scripts/ro/live.py add the tag).
// Wording approved by Sam, 5 Dec 2026; the name spelt "Crads-AI" as on the rest of the site (Sam, 6 Dec).
(function () {
  'use strict';
  var KEY = 'ro-renamed', q;
  try { q = new URLSearchParams(location.search); } catch (e) { return; }
  if (q.get('from') !== 'crads-ai') return;
  q.delete('from');
  var rest = q.toString();
  try { history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash); } catch (e) { /* the address keeps its marker */ }
  try {
    if (localStorage.getItem(KEY)) return;
    localStorage.setItem(KEY, '1');
  } catch (e) { /* no storage: show it this once anyway */ }

  var CSS = '.ro-renamed{display:flex;align-items:flex-start;gap:12px;margin:0;padding:10px 6px 10px 16px;background:#F1EEE4;border-left:3px solid #C8862A;color:#173D2A;font:500 15px/1.5 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:0;text-align:left}'
    + '.ro-renamed p{margin:0;padding:7px 0;flex:1;max-width:none;font:inherit;color:inherit}'
    + '.ro-renamed a{color:inherit;text-decoration:underline;text-underline-offset:2px}'
    + '.ro-renamed button{flex:none;width:44px;height:44px;margin:-4px 0;border:0;background:none;color:inherit;font:400 24px/1 system-ui,sans-serif;cursor:pointer;border-radius:4px}'
    + '.ro-renamed button:hover{background:rgba(23,61,42,.08)}'
    + '.ro-renamed button:focus-visible{outline:2px solid #173D2A;outline-offset:-2px}';

  function show() {
    var mast = document.querySelector('.mast');
    if (!mast || !mast.parentNode) return;
    var bar = document.createElement('div');
    bar.className = 'ro-renamed';
    bar.setAttribute('role', 'status');
    bar.innerHTML = '<style>' + CSS + '</style>'
      + '<p>Crads-AI’s services are now Restless Optimism. Same business, same prices. '
      + 'The software and its manual are still at <a href="https://crads-ai.com">crads-ai.com</a>.</p>'
      + '<button type="button" aria-label="Close this notice">×</button>';
    bar.querySelector('button').addEventListener('click', function () { bar.parentNode.removeChild(bar); });
    mast.parentNode.insertBefore(bar, mast.nextSibling);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
  else show();
})();
