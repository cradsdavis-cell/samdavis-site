"""One 404 file, two sites.

A static deployment has a single /404.html, and it answers on both domains. As published
it is the Restless Optimism page, so a wrong address on crads-ai.com showed the business's
"Page not found", wordmark and all (Sam, 7 Dec 2026: the software site is separate).

The software's own page lives in lib/crads-404.js, which shows it on crads-ai.com and does
nothing anywhere else. This step adds the one tag that loads it, as the last thing in
<head>: after the page's stylesheets, which the script takes out, and with no `defer`,
so the swap happens before anything paints. The status stays 404 on both domains, which
a rewrite to a second page would not give.

Run by scripts/ro/build.py. It is safe to run twice: the tag sits between markers and is
replaced, so a fresh 404.html from the page builder gets it added again
(`npm run ro:check` says so when it is missing).
"""
import re
import out

TAG = """<!-- crads-404 -->
<script src="/lib/crads-404.js"></script>
<!-- /crads-404 -->
"""
BLOCK = re.compile(r'<!-- crads-404 -->.*?<!-- /crads-404 -->\n', re.S)

base = BLOCK.sub('', out.site('404.html'))
assert base.count('</head>') == 1, '404.html: expected one </head>'
out.put_file('404.html', base.replace('</head>', TAG + '</head>'))
