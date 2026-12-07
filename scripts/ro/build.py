#!/usr/bin/env python3
"""Write the Restless Optimism pages that come from a script: every essay, the guides, the
Thursday letter and its issues, the completion certificates. It also adds, to the shared
404.html, the tag that shows the software site's own "Page not found" on crads-ai.com
(notfound.py).

    npm run ro            python3 scripts/ro/build.py           write what changed
    npm run ro:check      python3 scripts/ro/build.py --check   write nothing; exit 1 if a page is stale

How a page gets published now (since the move to restlessoptimism.com, 5 Dec 2026):
  1. its own script writes the page into _src/ as it always has (scripts/build-essay-*.py,
     scripts/build-guides.py, scripts/build-newsletter-index.mjs, the letter's web copy from
     the second brain, scripts/certificate-page.js). _src/ is never served;
  2. this script carries the words into the Restless Optimism shell at the served address.
Those scripts run this one when they finish, so step 2 needs no thought. The hand-built
pages (home, prices, about, the booking pages and so on) are not touched: edit those directly.
"""
import pathlib, runpy, sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import out  # noqa: E402

for part in ('reading.py', 'certs.py', 'notfound.py'):
    runpy.run_path(str(HERE / part))

if out.CHECK:
    if out.stale:
        print('stale (run `npm run ro`):', *out.stale, sep='\n  ')
        sys.exit(1)
    print('every generated Restless Optimism page is current')
else:
    print(f'wrote {len(out.written)} file(s)' + (':' if out.written else ', nothing had changed'), *out.written, sep='\n  ')
