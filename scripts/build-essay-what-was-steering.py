#!/usr/bin/env python3
"""Build writing/what-was-steering/index.html from the essay markdown.

Usage: python3 scripts/build-essay-what-was-steering.py <essay.md>
The markdown is mirrored in second-brain drafts/essay-what-was-steering.md.
Everything from "# What Was Steering?" up to "## References" is rendered verbatim,
except HTML comments. The essay's sources are markdown links in the text itself,
[words](https://...), and each becomes an outside link; the build fails if a link in
the text has no entry in the reference list, or the other way round.
After building, run `npm run sitemap`, `npm run feed`, `npm run llms` and `npm test`.
"""
import html, json, re, sys, pathlib

SLUG = "what-was-steering"
SRC = pathlib.Path(sys.argv[1]).read_text()
OUT = pathlib.Path(__file__).resolve().parent.parent / "_src" / "writing" / SLUG / "index.html"
DATE_PUBLISHED = "2026-12-17"

SRC = re.sub(r"<!--.*?-->", "", SRC, flags=re.S)
body_md = SRC[SRC.index("# What Was Steering?"):SRC.index("## References")]
MD_LINK = re.compile(r"\[([^\]]+)\]\((https?://[^)\s]+)\)")

def smart(s):
    s = re.sub(r'"([^"]*)"', "\u201c\\1\u201d", s)
    s = re.sub(r"(^|[\s\u201c(])'", "\\1\u2018", s)   # opening single quote
    return s.replace("'", "\u2019")

def plain(s):
    s = html.escape(s, quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    return re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", s)

def inline(s):
    # Quotes are curled across the whole paragraph first, so a quotation that opens
    # outside a link and closes inside it still pairs up; the link is cut in afterwards.
    links = []
    def hold(m):
        links.append(m.group(2))
        return f"\x00{len(links) - 1}\x01{m.group(1)}\x02"
    s = plain(smart(MD_LINK.sub(hold, s)))
    return re.sub(r"\x00(\d+)\x01(.*?)\x02",
                  lambda m: f'<a href="{html.escape(links[int(m.group(1))])}" target="_blank" rel="noopener">{m.group(2)}</a>', s)

# ---------- hero photo: Sam's own, from his "Hawaii 2025" album (never AI images, never stock) ----------
# Captured at screen resolution from Google Photos (17 Dec 2026); swap in the original if Sam exports it.
HERO = ('  <figure class="essay-figure hero photo"><img src="/writing/' + SLUG + '/hawaii-wave.jpg" '
        'alt="A surfer dropping into a wave as it starts to throw, seen across white water from black lava rocks, with a long mountain ridge behind" '
        'width="1344" height="756"><figcaption>Hawaii, 2025.</figcaption></figure>')

# ---------- body ----------
blocks = [b.strip() for b in re.split(r"\n\s*\n", body_md) if b.strip()]
TITLE = blocks.pop(0).lstrip("#").strip()
dek = blocks.pop(0).strip("*")
DESC = dek   # the standfirst is also what a search result and a link preview show
out = []
for b in blocks:
    lines = [l for l in b.split("\n") if l.strip()]
    if b.startswith("## "):
        h = b[3:].strip()
        hid = re.sub(r"[^a-z0-9]+", "-", h.lower()).strip("-")
        out.append(f'<h2 id="{hid}">{inline(h)}</h2>')
    elif b.startswith(("#", "[FIGURE", "[PHOTO", "- ")):
        sys.exit(f"unknown block {b[:60]!r}")
    else:
        out.append(f"<p>{inline(' '.join(lines))}</p>")

text_only = MD_LINK.sub(r"\1", body_md)
words = len(re.findall(r"\w+", text_only))
minutes = max(1, round(words / 230))
e_title = html.escape(TITLE)
url = f"https://crads-ai.com/writing/{SLUG}"
OG_IMG = f"https://crads-ai.com/writing/{SLUG}/og.jpg"

# ---------- references: one entry per source linked in the text ----------
_items, _ref_urls = [], []
for _line in SRC[SRC.index("## References"):].splitlines():
    if not _line.startswith("- "):
        continue
    _t = _line[2:].strip()
    _m = re.search(r"\s(https?://\S+)$", _t)
    if not _m:
        sys.exit(f"reference without a link: {_t[:60]!r}")
    _ref_urls.append(_m.group(1))
    _t = plain(smart(_t[:_m.start()].strip()))
    _items.append(f'<li id="ref-r{len(_items)}">{_t} <a class="ref-link" href="{html.escape(_m.group(1))}" target="_blank" rel="noopener">link</a></li>')
_body_urls = [u for _, u in MD_LINK.findall(body_md)]
if set(_body_urls) != set(_ref_urls) or len(_ref_urls) != len(set(_ref_urls)):
    sys.exit(f"links and references differ: only in the text {sorted(set(_body_urls) - set(_ref_urls))}, only in the list {sorted(set(_ref_urls) - set(_body_urls))}")
REFS_HTML = (
    '\n    <section class="essay-refs" id="references">\n      <details>\n        <summary>References</summary>\n        '
    + f"<h3>Sources</h3><ul>{''.join(_items)}</ul>"
    + "\n      </details>\n    </section>"
)

PAGE = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<link rel="icon" type="image/png" sizes="64x64" href="/lib/img/favicon.png">
<link rel="icon" type="image/x-icon" href="/lib/img/favicon.ico">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e_title} · Sam Davis</title>
<meta name="description" content="{html.escape(DESC)}">
<meta name="essay-lane" content="with-claude">
<link rel="stylesheet" href="/lib/site.css">
<script defer src="/lib/site.js"></script>
<link rel="canonical" href="{url}">
<link rel="alternate" type="application/rss+xml" title="Sam Davis · Writing" href="/writing/feed.xml">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Crads-AI">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e_title} · Sam Davis">
<meta property="og:description" content="{html.escape(DESC)}">
<meta property="og:image" content="{OG_IMG}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A surfer dropping into a breaking wave, seen from black lava rocks, with a mountain ridge behind">
<meta name="author" content="Sam Davis">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e_title}">
<meta name="twitter:description" content="{html.escape(DESC)}">
<meta name="twitter:image" content="{OG_IMG}">
<script type="application/ld+json">
{{"@context":"https://schema.org","@type":"Article","headline":{json.dumps(TITLE)},"description":{json.dumps(DESC)},
"author":{{"@id":"https://crads-ai.com/#sam-davis","@type":"Person","name":"Sam Davis","url":"https://crads-ai.com/about"}},
"image":"{OG_IMG}","datePublished":"{DATE_PUBLISHED}","mainEntityOfPage":"{url}"}}
</script>
<link rel="stylesheet" href="/writing/essay.css">
</head>
<body class="essay-page">

<nav class="site-nav-bar" aria-label="Primary">
</nav>

<main class="essay">
  <header class="essay-head">
    <p class="eyebrow"><a href="/writing">Writing</a> · Essay · {minutes} min read</p>
    <h1>{e_title}</h1>
    <p class="essay-dek">{inline(dek)}</p>
    <p class="essay-byline"><img src="/lib/img/sam-photo.jpg" alt="" width="36" height="36"> Sam Davis · December 2026</p>
    <p class="essay-process">Built from my own ideas and stories, with Claude as a drafting partner.</p>
  </header>

{HERO}

  <article class="essay-body">
{chr(10).join(out)}{REFS_HTML}
  </article>
</main>

<footer class="site-footer wrap">
</footer>

</body>
</html>
"""
if "\u2014" in PAGE or "\u2013" in PAGE:
    sys.exit("em or en dash in output")
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(PAGE)
print(f"wrote {OUT} ({words} words, {minutes} min, {len(_body_urls)} links, {len(_items)} references)")

# The page above is the essay as this script writes it, kept in _src/ (never served).
# scripts/ro/build.py carries it into the Restless Optimism shell at writing/<slug>/.
# A new essay also needs a line on the Writing page (writing/index.html) first.
import subprocess
subprocess.run([sys.executable, str(pathlib.Path(__file__).resolve().parent / "ro" / "build.py")], check=True)
