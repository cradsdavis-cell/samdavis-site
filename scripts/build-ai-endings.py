#!/usr/bin/env python3
"""Put the AI endings map into the Restless Optimism shell at /ai-endings.

    python3 scripts/build-ai-endings.py <tool.html>

<tool.html> is the self-contained page (its own styles and script). It lives with the essay
draft in the second brain, so change the tool there and run this again: never edit
ai-endings/index.html by hand. The masthead, letter form and footer are copied from the
Writing page, so they stay in step with the rest of the site. The tool's styles are nested
under .ae so they and ro.css can't reach each other, and the page is light only, like the
rest of the site. No folio pill: it would sit on the tool's own bar at the foot of the screen.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
tool = pathlib.Path(sys.argv[1]).read_text()
writing = (ROOT / 'writing/index.html').read_text()


def cut(text, start, end):
    i = text.index(start)
    return text[i:text.index(end, i) + len(end)]


def once(text, old, new):
    assert text.count(old) == 1, (text.count(old), old)
    return text.replace(old, new)


css = cut(tool, '<style>', '</style>')[7:-8]
css = once(css, ':root{color-scheme:light dark;', '&{color-scheme:light;')
css = once(css, ':root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}\n', '')
css = once(css, 'html{scroll-behavior:smooth;scroll-padding-top:20px}\n', '')
css = once(css, '@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}\n', '')
css = once(css, 'body{margin:0;background', '&{background')
css = once(css, 'overflow-x:clip}', '}')  # the page's own body already clips, and the tabs need to stick
# keyframes can't be nested, so they go in beside .ae
KF = r'@keyframes [\w-]+\{(?:[^{}]*\{[^{}]*\})+\}'
keyframes = ''.join(re.findall(KF, css))
css = re.sub(KF, '', css)
assert '@keyframes' not in css
assert not re.search(r'(^|[},])\s*(html|body|:root)\b', css), 'a page-level rule would leak'

body = tool[tool.index('<body>') + 6:tool.index('</body>')].strip()
body = once(body, '<main class="band" id="endings"', '<div class="band" id="endings"')
body = once(body, '</main>', '</div>')
body = once(body, '<header class="band title">', '<div class="band title">')
body = once(body, '</header>', '</div>')
body = once(body, '<footer class="band" id="about"', '<section class="band" id="about"')
body = once(body, '</footer>', '</section>')
body = body.replace('https://restlessoptimism.com/writing/', '/writing/')
# tests/deadLinks.test.js reads href="#..." literally, so links the script builds are spelled another way
body = re.sub(r'href="#\$\{([^}]+)\}"', r'''href="${'#'+\1}"''', body)
# the tool lines up with the masthead's margins
css += '''
.band,.tabs,.sub,#bar{padding-inline:max(var(--gut),calc(50% - 640px))}.in{max-width:none}.score>*{max-width:none}'''

mast = cut(writing, '<header class="mast">', '</header>').replace(' aria-current="page"', '')
foot = cut(writing, '<footer class="foot">', '</footer>').replace(' aria-current="page"', '')
form = cut(writing, '<form class="letterform"', '</form>').replace('email-w', 'email-e')
fonts = cut(writing, '<link rel="preconnect" href="https://fonts.googleapis.com">', 'rel="stylesheet">')

URL = 'https://restlessoptimism.com/ai-endings'
TITLE = 'Where AI could take us by 2100: eight endings and their odds'
DESC = ('An interactive map of eight ways AI could turn out by 2100, with rough odds from three points of view. '
        'Solve a problem, or move a slider, and watch the odds change.')

page = f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{TITLE} · Restless Optimism</title>
<link rel="canonical" href="{URL}">
<meta name="description" content="{DESC}">
<link rel="icon" href="/assets/leaf-mark.svg" type="image/svg+xml">
{fonts}
<link rel="stylesheet" href="/ro.css">
<style>
html{{scroll-behavior:smooth;scroll-padding-top:20px}}
{keyframes}
@media(prefers-reduced-motion:reduce){{html{{scroll-behavior:auto}}}}
body{{overflow-x:clip}}
.more{{padding:clamp(40px,6vw,72px) 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px clamp(32px,6vw,88px)}}
.more h2{{font-size:clamp(26px,2.4vw,34px);line-height:1.1;margin:0 0 12px}}
.more p{{font-size:17px;line-height:1.55;color:var(--soft);margin:0 0 16px;max-width:34em}}
.more p a{{color:var(--ink);text-decoration:none;border-bottom:1.5px solid var(--amb)}}
.more+.foot{{margin-top:0}}
@media(max-width:900px){{.more{{grid-template-columns:1fr}}}}
.ae{{
{css.strip()}
}}
</style>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Restless Optimism">
<meta property="og:url" content="{URL}">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:image" content="https://restlessoptimism.com/assets/og-restless-optimism.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Restless Optimism, by Dr Sam Davis">
<meta name="twitter:card" content="summary_large_image">
<script defer src="/lib/analytics.js"></script>
<script defer src="/ro-renamed.js"></script>
</head>
<body>
<main>
<div class="wrap">
  {mast}
</div>

<div class="ae">
{body}
</div>

<section class="wrap" aria-label="More on this">
  <div class="more">
    <div>
      <h2 class="h-serif">Read more on this</h2>
      <p><a href="/writing/is-ten-percent-a-lot">Is Ten Percent a Lot?</a> is about what odds like these mean. <a href="/writing/what-comes-after-agents">What Comes After Agents?</a> is about the steps on the way.</p>
    </div>
    <div id="letter">
      <h2 class="h-serif">One letter, every Thursday.</h2>
      <p>One essay and three bits of AI news worth your time. Free, and one click to leave.</p>
      {form}
    </div>
  </div>
  {foot}
</section>
</main>
<script src="/ro.js"></script>
</body>
</html>
'''
out = ROOT / 'ai-endings/index.html'
out.parent.mkdir(exist_ok=True)
out.write_text(page)
print(f'wrote {out.relative_to(ROOT)} ({len(page) // 1024} KB)')
