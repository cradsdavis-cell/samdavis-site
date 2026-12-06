# _src: pages as their own scripts write them

Never served (`_src/` is in `.vercelignore`). Since the move to restlessoptimism.com
(5 Dec 2026) a page that comes from a script is published in two steps:

1. Its own script writes it here, as it always has, in the pre-rebrand markup:

   | Pages | Written by |
   |---|---|
   | `writing/<slug>/index.html` | `scripts/build-essay-<name>.py <essay.md>` |
   | `guides/index.html`, `guides/<slug>/index.html` | `scripts/build-guides.py <dir>` (see its NOT IN STEP note: the pages here are ahead of it) |
   | `newsletter/<N>/index.html` | the second brain's `cockpit/tools/newsletter/web.mjs` |
   | `newsletter/index.html` | `npm run newsletter` |
   | `certificates/CA-XXXXXX.html`, `certificates/index.html` | `scripts/certificate-page.js` |

2. `npm run ro` (`scripts/ro/build.py`) carries the words into the Restless Optimist shell
   at the served address (`writing/<slug>/`, `guides/`, `newsletter/`, `certificates/`), and
   copies an essay's images from `writing/<slug>/` to `assets/essays/<slug>/`.

Every script in step 1 runs step 2 when it finishes. `npm test` fails if a served page is
not what step 2 would write (`tests/roPages.test.js`), so never edit a served copy of
these pages by hand: change the page here, or its script, then `npm run ro`.

The nav and footer inside these files are leftovers of the old markup and are thrown
away by step 2; the served pages carry the Restless Optimist masthead and footer.

A new essay also needs its line on the Writing page (`writing/index.html`, hand-built)
before step 2 will run. After any publish: `npm run sitemap && npm run feed && npm run llms && npm test`.

These files were the live pages until 5 Dec 2026 (`main` at `ecb0db1`); the other pages
replaced that day are in `archive/2026-12-05-pre-rebrand/`.
