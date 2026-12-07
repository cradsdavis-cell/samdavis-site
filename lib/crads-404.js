// lib/crads-404.js - one 404 file, two sites.
//
// A static deployment has a single /404.html and it answers on both domains. As
// published it is the Restless Optimism page, so a wrong address on crads-ai.com
// showed the business's "Page not found", wordmark and all (Sam, 7 Dec 2026: the
// software site is separate).
//
// /404.html loads this file in its <head>, after its own stylesheets, with no
// `defer` (scripts/ro/notfound.py adds the tag). On crads-ai.com it turns the page
// into the software's own: it drops the Restless Optimism stylesheets and brings in
// lib/site.css before anything paints, then swaps the page body for PAGE below and
// loads lib/site.js, which fills the menu and footer as on every software page.
// On any other host it does nothing, and with scripts off the Restless Optimism
// page shows. The status stays 404 on both, which a rewrite to a second page
// would not give.
//
// Headline and lede are the words the site's 404 already had (Sam's wording).
(function () {
  'use strict';

  // the live domain, with or without www, and the dev server's name for it
  const HOSTS = /(^|\.)crads-ai\.(com|localhost)$/;
  const TITLE = 'Page not found · Crads-AI';

  // The menu and footer are empty shells: lib/site.js fills them.
  const PAGE = [
    '<nav class="site-nav-bar" aria-label="Primary"></nav>',
    '<main data-crads>',
    '  <section class="page-head wrap nf-head">',
    '    <div>',
    '      <p class="eyebrow">Error 404</p>',
    '      <h1>That page <em>wandered off.</em></h1>',
    '      <p class="lead">The link&rsquo;s broken or the page has moved. No drama, here&rsquo;s the way back.</p>',
    '      <div class="ctas">',
    '        <a class="cta-primary" href="/">Back to Crads-AI</a>',
    '        <a class="cta-secondary" href="/docs">Read the docs →</a>',
    '        <a class="cta-secondary" href="/download">Download →</a>',
    '      </div>',
    '    </div>',
    '  </section>',
    '</main>',
    '<footer class="site-footer wrap"></footer>',
  ].join('\n');

  const HEAD = '<link rel="icon" type="image/png" sizes="64x64" href="/lib/img/favicon.png">'
    + '<link rel="icon" type="image/x-icon" href="/lib/img/favicon.ico">'
    + '<link rel="stylesheet" href="/lib/site.css">'
    // the Restless Optimism body stays out of sight until it is swapped
    + '<style>html.crads-404 body>main:not([data-crads]){display:none}'
    + '.nf-head .lead{max-width:var(--read-col);color:var(--ink-soft)}'
    + '.nf-head .ctas{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-2) var(--space-3);margin-top:var(--space-3)}</style>';

  if (typeof module === 'object' && module.exports) {
    module.exports = { HOSTS, TITLE, PAGE, HEAD };
  }

  if (typeof document === 'undefined' || !HOSTS.test(location.hostname)) return;
  const d = document;
  d.documentElement.className += ' crads-404';
  d.title = TITLE;
  d.querySelectorAll('link[rel="stylesheet"],link[rel="icon"],link[rel="preconnect"],style')
    .forEach((n) => n.remove());
  d.write(HEAD); // written by the parser, so the stylesheet blocks the first paint

  function swap() {
    d.querySelectorAll('body > main:not([data-crads])').forEach((n) => n.remove());
    d.body.insertAdjacentHTML('beforeend', PAGE);
    const s = d.createElement('script');
    s.src = '/lib/site.js';
    d.head.appendChild(s);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', swap);
  else swap();
})();
