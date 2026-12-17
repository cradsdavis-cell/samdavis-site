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

# ---------- figures: Sam's own photos and hand-built diagrams, placed after the paragraph that starts with the anchor ----------
# Every diagram restates the essay's own text and its sources; nothing new is claimed in a figure.
def photo(fn, alt, cap, w, h, cls="wide"):
    return (f'<figure class="essay-figure {cls} photo"><img src="/writing/{SLUG}/{fn}" alt="{alt}" '
            f'width="{w}" height="{h}" loading="lazy"><figcaption>{cap}</figcaption></figure>')

SENSES = [(5, "see"), (4, "hear"), (3, "feel"), (2, "smell"), (1, "taste")]
_NUM = 'style="font-family:var(--serif);font-weight:700;font-size:{}px" fill="var(--ink-deep)"'
_wide = "".join(
    f'<text x="{66 + 132 * i}" y="52" text-anchor="middle" {_NUM.format(46)}>{n}</text>'
    f'<text x="{66 + 132 * i}" y="86" text-anchor="middle" class="d-label">{w}</text>'
    + "".join(f'<circle cx="{66 + 132 * i - 10 * (n - 1) + 20 * k}" cy="118" r="7" fill="var(--accent)"/>' for k in range(n))
    for i, (n, w) in enumerate(SENSES))
_narrow = "".join(
    f'<text x="34" y="{40 + 46 * i}" text-anchor="middle" {_NUM.format(32)}>{n}</text>'
    f'<text x="66" y="{38 + 46 * i}" class="d-label">{w}</text>'
    + "".join(f'<circle cx="{168 + 24 * k}" cy="{32 + 46 * i}" r="7" fill="var(--accent)"/>' for k in range(n))
    for i, (n, w) in enumerate(SENSES))
D_SENSES = ('<figure class="essay-figure diagram" aria-label="Diagram: five things to see, four to hear, three to feel, two to smell, one to taste">'
            f'<svg class="only-wide" viewBox="0 0 660 144" role="img" xmlns="http://www.w3.org/2000/svg">{_wide}</svg>'
            f'<svg class="only-narrow" viewBox="0 0 340 240" role="img" xmlns="http://www.w3.org/2000/svg">{_narrow}</svg>'
            '<figcaption>The 5-4-3-2-1 technique as I did it, sitting on my board and breathing slowly.</figcaption></figure>')

def guess(name, why, mark, verdict):
    return (f'<div class="guess-row"><div><div class="g-name">{name}</div><div class="g-why">{why}</div></div>'
            f'<div class="g-verdict"><span class="g-mark {mark}"></span>{verdict}</div></div>')
D_GUESSES = ('<figure class="essay-figure figure-card" aria-label="Figure: three guesses at what was steering, each set against one study">'
             '<p class="fig-title">Three guesses at what was steering</p>'
             + guess("Muscle memory", "Expert golfers had poor memories of the putts they’d just made, which the researchers took as a sign that a practised skill runs without step-by-step attention (Beilock and Carr, 2001).", "full", "Most behind it")
             + guess("Another part of the brain", "In 27 people in flow, the areas linked to thinking about yourself and to threat went quieter while others got busier. They were doing mental arithmetic in a scanner (Ulrich et al., 2014).", "half", "A hint")
             + guess("A shift to the calm side of the nervous system", "In 22 men, flow went with more activity on the calming side, and also with moderate arousal on the fight-or-flight side. Both may be running at once (Peifer et al., 2014).", "half", "Half right")
             + '<figcaption>One study each, so none of this is settled. The verdicts are my reading of them.</figcaption></figure>')

D_FEEDBACK = ('<figure class="essay-figure figure-card" aria-label="Figure: a gut feeling can be trusted where there is feedback to learn from, as with a wave, and not where there is none, as with the Earth moving">'
              '<p class="fig-title">When to trust a gut feeling</p>'
              '<div class="hold"><div class="hold-top">Is there feedback to learn from?</div><div class="hold-paths">'
              '<div class="hold-path both"><p class="hp-name">Yes: a wave</p><p class="hp-what">It gives you an answer within seconds, every time.</p><p class="hp-eg">A gut feeling here has had the chance to learn.</p></div>'
              '<div class="hold-path bend"><p class="hp-name">No: the Earth moving</p><p class="hp-what">Our bodies pick up changes in motion, and the Earth’s motion barely changes.</p><p class="hp-eg">A gut feeling here can be confidently wrong.</p></div>'
              '</div></div>'
              '<figcaption>Kahneman and Klein (2009): trust intuition when the environment is regular enough to learn, and you’ve had the chance to learn it.</figcaption></figure>')

_AH = ('<defs><marker id="{0}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">'
       '<path d="M0,0 L10,5 L0,10 z" fill="var(--accent-deep)"/></marker></defs>')
D_MIDDLE = ('<figure class="essay-figure diagram" aria-label="Diagram: analysing on one side and feeling on the other, each going wrong on its own, with both together in the middle">'
            '<svg class="only-wide" viewBox="0 0 660 214" role="img" xmlns="http://www.w3.org/2000/svg">' + _AH.format("ahm")
            + '<text x="118" y="30" text-anchor="middle" class="d-strong">Analysing</text><text x="542" y="30" text-anchor="middle" class="d-strong">Feeling</text>'
            '<text x="330" y="26" text-anchor="middle" class="d-strong">Both</text>'
            '<g stroke="var(--accent-deep)" stroke-width="2.5" fill="none" marker-end="url(#ahm)"><path d="M132,64 L306,64"/><path d="M528,64 L354,64"/></g>'
            '<circle cx="118" cy="64" r="9" fill="var(--bg-main)" stroke="var(--ink-deep)" stroke-width="2"/>'
            '<circle cx="542" cy="64" r="9" fill="var(--bg-main)" stroke="var(--ink-deep)" stroke-width="2"/>'
            '<circle cx="330" cy="64" r="15" fill="var(--accent-deep)"/>'
            '<text x="330" y="106" text-anchor="middle" class="d-small">where I’d sit</text>'
            '<text x="118" y="106" text-anchor="middle" class="d-small">The West is very good at it</text><text x="542" y="106" text-anchor="middle" class="d-small">The East is very good at it</text>'
            '<text x="118" y="158" text-anchor="middle" class="d-small">On its own:</text><text x="118" y="184" text-anchor="middle" class="d-label">anxious on the shore</text>'
            '<text x="542" y="158" text-anchor="middle" class="d-small">On its own, unchecked:</text><text x="542" y="184" text-anchor="middle" class="d-label">a flat Earth</text></svg>'
            '<svg class="only-narrow" viewBox="0 0 340 318" role="img" xmlns="http://www.w3.org/2000/svg">' + _AH.format("ahmn")
            + '<text x="170" y="24" text-anchor="middle" class="d-strong">Analysing</text><text x="170" y="48" text-anchor="middle" class="d-small">The West is very good at it</text>'
            '<text x="170" y="72" text-anchor="middle" class="d-small">On its own: anxious on the shore</text>'
            '<path d="M170,86 L170,118" stroke="var(--accent-deep)" stroke-width="2.5" marker-end="url(#ahmn)"/>'
            '<rect x="70" y="124" width="200" height="66" fill="var(--accent-deep)"/>'
            '<text x="170" y="152" text-anchor="middle" class="d-strong d-inv">Both</text><text x="170" y="176" text-anchor="middle" class="d-small d-inv">where I’d sit</text>'
            '<path d="M170,228 L170,196" stroke="var(--accent-deep)" stroke-width="2.5" marker-end="url(#ahmn)"/>'
            '<text x="170" y="254" text-anchor="middle" class="d-strong">Feeling</text><text x="170" y="278" text-anchor="middle" class="d-small">The East is very good at it</text>'
            '<text x="170" y="302" text-anchor="middle" class="d-small">On its own, unchecked: a flat Earth</text></svg>'
            '<figcaption>Two ways of finding things out. Each one on its own went wrong.</figcaption></figure>')

_YES = '<circle cx="{0}" cy="{1}" r="15" fill="var(--accent-deep)"/><text x="{0}" y="{2}" text-anchor="middle" class="d-small">yes</text>'
_UNK = ('<circle cx="{0}" cy="{1}" r="15" fill="var(--bg-main)" stroke="var(--ink-deep)" stroke-width="2" stroke-dasharray="4 4"/>'
        '<text x="{0}" y="{3}" text-anchor="middle" class="d-strong">?</text><text x="{0}" y="{2}" text-anchor="middle" class="d-small">nobody can be sure</text>')
D_THERE = ('<figure class="essay-figure diagram" aria-label="Diagram: in the barrel something did the steering and I was there for it; a machine does the steering too, and whether anyone is there is unknown">'
           '<svg class="only-wide" viewBox="0 0 660 258" role="img" xmlns="http://www.w3.org/2000/svg">'
           '<text x="382" y="28" text-anchor="middle" class="d-strong">Me, in the barrel</text><text x="560" y="28" text-anchor="middle" class="d-strong">A machine</text>'
           '<path d="M0,48 L660,48 M0,152 L660,152" stroke="var(--rule)" stroke-width="1.5"/>'
           '<text x="8" y="94" class="d-label">Something doing the steering</text><text x="8" y="118" class="d-small">intelligence</text>'
           '<text x="8" y="198" class="d-label">Someone there for it</text><text x="8" y="222" class="d-small">consciousness</text>'
           + _YES.format(382, 90, 130) + _YES.format(560, 90, 130) + _YES.format(382, 194, 234) + _UNK.format(560, 194, 234, 200)
           + '</svg><svg class="only-narrow" viewBox="0 0 340 300" role="img" xmlns="http://www.w3.org/2000/svg">'
           '<text x="96" y="22" text-anchor="middle" class="d-small">Me, in the barrel</text><text x="244" y="22" text-anchor="middle" class="d-small">A machine</text>'
           '<path d="M0,36 L340,36 M0,166 L340,166" stroke="var(--rule)" stroke-width="1.5"/>'
           '<text x="170" y="64" text-anchor="middle" class="d-label">Something doing the steering</text><text x="170" y="84" text-anchor="middle" class="d-small">intelligence</text>'
           + _YES.format(96, 114, 150) + _YES.format(244, 114, 150)
           + '<text x="170" y="194" text-anchor="middle" class="d-label">Someone there for it</text><text x="170" y="214" text-anchor="middle" class="d-small">consciousness</text>'
           + _YES.format(96, 244, 280) + _UNK.format(244, 244, 280, 250)
           + '</svg><figcaption>Two separate questions. A yes to the first doesn’t tell you the answer to the second.</figcaption></figure>')

FIGURES = [
    ("When I first started surfing properly in Australia", photo("maroubra.jpg", "A wide sandy beach seen across green dune scrub, with a rocky point and a low green headland behind", "Maroubra Beach, Sydney, January 2024.", 1339, 710)),
    ("In Hawaii I found something that helped.", D_SENSES),
    ("My surfing improved drastically.", photo("one-wave.jpg", "Three frames of Sam riding a small wave at dusk, crouched low in the first two and standing in the third", "Me on one small wave, three frames a second apart. Hawaii, December 2025.", 1174, 480)),
    ("The third guess is half right.", D_GUESSES),
    ("Take that feedback away", D_FEEDBACK),
    ("I sit in the middle", D_MIDDLE),
    ("I honestly don't know what intuition is", D_THERE),
    ("I can't settle any of that from a surfboard.", photo("hawaii-sunset.jpg", "An orange sunset over rippled water, with palm trees and a long ridge in silhouette", "Hawaii, November 2025.", 1512, 812)),
]
_placed = set()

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
    for _anchor, _fig in FIGURES:
        if b.startswith(_anchor):
            out.append(_fig)
            _placed.add(_anchor)
if len(_placed) != len(FIGURES):
    sys.exit(f"figure anchors not found: {[a for a, _ in FIGURES if a not in _placed]}")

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
