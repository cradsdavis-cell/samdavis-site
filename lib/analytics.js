// lib/analytics.js - Vercel Web Analytics for the pages that don't load
// lib/site.js (every restlessoptimism.com page: they carry their own masthead,
// so they have no use for the nav code in site.js). Same behaviour as the
// analytics block in site.js, and tests/analytics.test.js runs both files
// through the same checks: cookieless page views, plus the two conversion
// clicks carrying only the from/to paths. Listed in the privacy policy, so
// adding an event here means updating that too.
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  function initAnalytics() {
    if (document.querySelector('script[src="/_vercel/insights/script.js"]')) return;
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    var s = document.createElement('script');
    s.defer = true;
    s.src = '/_vercel/insights/script.js';
    document.head.appendChild(s);
  }
  try { initAnalytics(); } catch (e) { /* never block the page */ }

  var SITE_ORIGINS = ['https://restlessoptimism.com', 'https://crads-ai.com'];
  var CONVERSIONS = [
    { name: 'Book click', match: function (p) { return p === '/book' || p.indexOf('/book/') === 0; } },
    { name: 'Download click', match: function (p) { return p === '/download' || p.indexOf('/download/') === 0; } },
  ];
  function initConversionClicks() {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || typeof window.va !== 'function') return;
      var url;
      try { url = new URL(a.getAttribute('href'), window.location.href); } catch (err) { return; }
      if (url.origin !== window.location.origin && SITE_ORIGINS.indexOf(url.origin) === -1) return;
      var path = url.pathname.replace(/\/+$/, '') || '/';
      for (var i = 0; i < CONVERSIONS.length; i++) {
        if (CONVERSIONS[i].match(path)) {
          window.va('event', { name: CONVERSIONS[i].name, data: { from: window.location.pathname, to: path } });
          return;
        }
      }
    }, true);
  }
  try { initConversionClicks(); } catch (e) { /* never block the page */ }
})();
