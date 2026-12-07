"""The completion-certificate pages in the Restless Optimism shell: certificates/index.html
(what the certificate means, and a box to check an ID) and one page per certificate.

Run by scripts/ro/build.py (npm run ro). The words are the pages scripts/certificate-page.js
writes to _src/certificates/, carried over with their class names. Changes, and nothing else:
  - the look: the shell, masthead and footer of this site, and the styles below;
  - the voice (Sam, 4 Dec 2026: "we / us", Sam as "our founder"): "with Sam Davis, PhD" reads
    "with our founder, Sam Davis, PhD".
Left exactly as issued, because each page is the public record of a certificate a person
already holds (their PDF and their LinkedIn entry say the same): "Issued by Crads AI",
"signed by Sam Davis, PhD", the CA- IDs, the dates, the LinkedIn link and the CV line.
Each certificate page keeps its noindex: it carries a person's name.

Future certificates name Restless Optimism as the issuer (Sam, 4 Dec 2026: "Change future
ones"); the index page says so in the wording Sam approved the same day ("Yes, use it").
The "Who issues it" note names no date (Sam, 5 Dec 2026: "Certificates issued while we were called Crads AI say Crads AI"), so nothing waits on go-live.

Ported 5 Dec 2026 from build-certs.py in the second brain's build folder; same output.
"""
import re
import out

SIGNED = 'signed by Sam Davis, PhD'
WITH = (' with Sam Davis, PhD', ' with our founder, Sam Davis, PhD')
WHO = ('      <h3>Who issues it</h3>\n'
       '      <p>Certificates issued while we were called Crads AI say Crads AI. '
       'Later ones say Restless Optimism. It is the same business, and both stay valid.</p>\n')
INDEX_WORDS = [
    ('Every Crads AI completion certificate has an ID like', 'Every completion certificate we issue has an ID like'),
    ("      <h3>What it isn't</h3>\n", WHO + "      <h3>What it isn't</h3>\n"),
    ('issuing organisation Crads AI, the certificate ID', 'the issuing organisation named on your certificate, the certificate ID'),
    ('"completion certificate", Crads AI and the month it was issued.', '"completion certificate", the issuer named on your certificate and the month it was issued.'),
]


def show(path):
    return out.src(path)


CSS = """
/* the certificate: one record on paper, the holder's name first */
.cert-page{padding:clamp(56px,9vh,104px) 0 clamp(40px,6vh,72px)}
.cert-card{max-width:780px;background:var(--paper);border-top:2px solid var(--ink);padding:clamp(28px,4.4vw,56px);position:relative}
.cert-card::before{content:"";position:absolute;left:clamp(28px,4.4vw,56px);top:-7px;width:10px;height:10px;border-radius:50%;background:var(--bone);border:2px solid var(--amb)}
.cert-card .cert-status{display:flex;align-items:center;gap:10px;font:600 11.5px/1.3 var(--sans);letter-spacing:.16em;text-transform:uppercase;color:var(--ink);margin:0 0 26px}
.cert-card .cert-status::before{content:"";width:9px;height:9px;border-radius:50%;background:var(--ink);flex:none}
.cert-card .cert-status.withdrawn{color:#9a3b1f}
.cert-card .cert-status.withdrawn::before{background:#9a3b1f}
.cert-card h1{font-size:clamp(38px,4.6vw,60px);line-height:1.04;margin:0 0 18px;text-wrap:balance;overflow-wrap:anywhere}
.cert-card .cert-program{color:var(--ink);font-family:var(--serif);font-variation-settings:'opsz' 36,'SOFT' 40;font-weight:600;font-size:clamp(22px,2.1vw,28px);line-height:1.2;letter-spacing:-.012em;margin:0 0 30px}
.cert-card .cert-program span{display:block;font:500 14px/1.3 var(--sans);letter-spacing:0;color:var(--soft);margin:0 0 6px}
.cert-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:20px 28px;margin:0 0 34px;padding:24px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.cert-facts div{min-width:0}
.cert-facts dt{font:600 11.5px/1.3 var(--sans);letter-spacing:.16em;text-transform:uppercase;color:var(--amb-ink);margin:0 0 6px}
.cert-facts dd{margin:0;font:16px/1.45 var(--sans)}
.cert-card h2{font:600 15px/1.3 var(--sans);margin:26px 0 8px}
.cert-card p,.cert-card li{font-size:17px;line-height:1.6;color:var(--soft)}
.cert-card p{margin:0}
.cert-card ul{list-style:none;margin:0;padding:0}
.cert-card li{position:relative;padding:3px 0 3px 22px}
.cert-card li::before{content:"";position:absolute;left:1px;top:13px;width:7px;height:7px;border-radius:50%;background:var(--amb)}
.cert-card a{color:var(--ink);text-decoration:none;border-bottom:1.5px solid var(--amb)}
.cert-card a:hover{color:var(--amb-ink)}
.cert-claim{margin-top:34px;padding-top:6px;border-top:1px solid var(--line)}
.cert-claim a{font-weight:600}
.cert-claim em{font-style:italic;color:var(--ink)}

/* the page about the certificate: check an ID, then what it means */
.cert-explain{max-width:40em}
/* on a wide screen the card and the explainer sit centred, as the essays do */
@media (min-width:1001px){ .cert-card,.cert-explain{margin-left:auto;margin-right:auto} .cert-explain{max-width:680px} }
.cert-explain h1{font-size:clamp(40px,4.4vw,64px);line-height:1.04;margin:18px 0 24px;text-wrap:balance}
.cert-explain .lede{font-size:clamp(18px,1.45vw,21px);line-height:1.55;color:var(--soft);margin:0 0 26px}
.cert-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.cert-check{display:flex;flex-wrap:wrap;max-width:360px;margin:0 0 10px}
.cert-check input{flex:1;min-width:0;width:auto;font:15px var(--sans);letter-spacing:.06em;text-transform:uppercase;padding:12px 14px;border:1px solid var(--line);border-right:0;background:#fff;color:var(--ink);border-radius:0}
.cert-check input::placeholder{color:rgba(23,61,42,.4)}
.cert-check button{font:600 14px var(--sans);padding:12px 20px;border:0;background:var(--ink);color:var(--bone);cursor:pointer;border-radius:0}
.cert-check button:hover{background:#0f2a1d}
.cert-check-msg{min-height:1.6em;font:14.5px/1.5 var(--sans);color:#9a3b1f;margin:0 0 8px}
.cert-id{white-space:nowrap;font-family:var(--sans);letter-spacing:.06em}
.cert-explain h2{font-family:var(--serif);font-variation-settings:'opsz' 36,'SOFT' 40;font-weight:600;font-size:clamp(26px,2.3vw,32px);line-height:1.12;letter-spacing:-.012em;margin:56px 0 14px;padding-top:28px;border-top:2px solid var(--ink)}
.cert-explain h3{font-family:var(--serif);font-variation-settings:'opsz' 36,'SOFT' 40;font-weight:600;font-size:22px;line-height:1.2;letter-spacing:-.01em;margin:38px 0 8px}
.cert-explain p,.cert-explain li{font-size:18.5px;line-height:1.62}
.cert-explain p{margin:0 0 14px}
.cert-explain p.eyebrow{font-size:11.5px;line-height:1.3;margin:0}
.cert-explain p.meta{font:600 11.5px/1.4 var(--sans);letter-spacing:.16em;text-transform:uppercase;color:var(--amb-ink);margin:0 0 12px}
.cert-explain ul{list-style:none;margin:0 0 16px;padding:0}
.cert-explain li{position:relative;padding:5px 0 5px 26px}
.cert-explain li::before{content:"";position:absolute;left:2px;top:16px;width:8px;height:8px;border-radius:50%;background:var(--amb)}
@media (max-width:520px){ .cert-facts{grid-template-columns:1fr 1fr} }
@media (max-width:380px){ .cert-facts{grid-template-columns:1fr} }
"""

SHELL = """<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{robots}<title>{title} · Restless Optimism, by Dr Sam Davis</title>
<meta name="description" content="{desc}">
<link rel="icon" href="../assets/leaf-mark.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,500..700&family=Fraunces:opsz,wght,SOFT@9..144,400..700,0..100&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../ro.css">
<style>{css}</style>
</head>
<body>
<main>
<section class="wrap" id="top" aria-labelledby="ct-h">
  <header class="mast">
    <a class="word" href="/"><img src="../assets/leaf-mark.svg" alt="" width="23" height="36">Restless Optimism<span>by Dr Sam Davis</span></a>
    <nav aria-label="Site"><a class="s" href="/offer"><span class="for">If you run a business</span><span class="to">The AI roadmap</span></a><a class="s" href="/projects"><span class="for">If you have a project</span><span class="to">Projects</span></a><a class="s" href="/writing"><span class="for">If you are curious</span><span class="to">Writing</span></a><a class="about" href="/about">About</a></nav>
  </header>
  <div class="cert-page">
{body}
  </div>
</section>
<div class="wrap">
  <footer class="foot">
    <nav aria-label="Footer"><a href="/">Home</a><a href="/projects">Projects</a><a href="/websites">Websites</a><a href="/writing">Writing</a><a href="/guides">Guides</a><a href="/newsletter">Thursday letter</a><a href="/about">About</a><a href="/offer">Prices</a><a href="/membership">Membership</a></nav>
    <div class="small">
      <p><img src="../assets/leaf-mark.svg" alt="">Calls on Google Meet, at times that work from Sydney to Eryri.</p>
      <p>Email <a href="mailto:sam@restlessoptimism.com">sam@restlessoptimism.com</a></p>
      <p>We also make Crads-AI, a free, open-source AI assistant that runs on a server you own. It has its own site: <a href="https://crads-ai.com">crads-ai.com</a></p>
      <p>Restless Optimism is run by Samuel Davis, a sole trader &middot; ABN 26 929 349 775 &middot; Ffestiniog, Wales</p>
    </div>
  </footer>
</div>
</main>
{scripts}</body>
</html>
"""


def parts(live):
    title = re.search(r'<title>([^<]*)</title>', live).group(1)
    desc = re.search(r'<meta name="description" content="([^"]*)"', live).group(1)
    body = re.search(r'<main class="wrap cert-page">\n(.*?)\n  </main>', live, re.S).group(1)
    return title, desc, body


def voice(body, n, where):
    """Sam is "our founder" in the sentences; his signature on the record stays as issued."""
    assert body.count(WITH[0]) == n, (where, body.count(WITH[0]))
    body = body.replace(*WITH)
    assert 'cradsdavis@gmail.com' not in body and '—' not in body, where
    return body


def curl(page):
    """Typographic quotes in the text a visitor reads; tags, scripts and styles are left alone."""
    parts = []
    for part in re.split(r'(<script\b.*?</script>|<style\b.*?</style>|<[^>]+>)', page, flags=re.S):
        if not part.startswith('<'):
            part = re.sub(r'"([^"<>]+)"', r'&ldquo;\1&rdquo;', part)
            part = re.sub(r"(?<=[\w.,;])'", '&rsquo;', part.replace('&#39;', "'"))
        parts.append(part)
    return ''.join(parts)


def write(path, **kw):
    kw.setdefault('scripts', '')
    kw.setdefault('robots', '')
    out.put_page(path, curl(SHELL.format(css=CSS, **kw)))


# ---------------------------------------------------- one page per certificate
names = sorted(p.stem for p in (out.SRC / 'certificates').glob('CA-*.html'))
assert len(names) >= 7 and all(re.fullmatch(r'CA-[0-9A-Z]{6}', n) for n in names), names
for cid in names:
    live = show(f'certificates/{cid}.html')
    assert '<meta name="robots" content="noindex">' in live, cid
    title, desc, body = parts(live)
    # A withdrawn certificate keeps its record but says so, and loses the "claim it" section
    # (so its ID shows once, not three times) and the "Valid. Issued by" line.
    withdrawn = '<p class="cert-status withdrawn">' in body
    assert body.count('<h1>') == 1 and body.count(SIGNED) == 1 and body.count(cid) >= (1 if withdrawn else 3), cid
    holder, rest = title.split(': ', 1)
    program = rest.split(' · ')[0]
    body = voice(body, 2, cid).replace('<h1>', '<h1 class="h-serif" id="ct-h">', 1)
    assert body.count(SIGNED) == 1 and (withdrawn or 'Issued by Crads AI.' in body), cid
    write(f'certificates/{cid}.html', title=f'{holder}: {program}, completion certificate', desc=desc, body=body,
          robots='<meta name="robots" content="noindex">\n')

# ------------------------------------------- what it means, and the ID check
live = show('certificates/index.html')
title, desc, body = parts(live)
script = re.search(r'</main>\s*\n(<script>\n\(function \(\) \{\n  var form = document.getElementById\(\'cert-check\'\);.*?</script>)\n', live, re.S).group(1)
assert script.count("'/certificates/' + id") == 3 and script.count('sam@restlessoptimism.com') == 1
body = voice(body, 2, 'index')
for a, b in INDEX_WORDS:
    assert body.count(a) == 1, a
    body = body.replace(a, b)
for a, b in (('<p class="eyebrow">Completion certificates</p>\n      <h1>', '<p class="eyebrow">Completion certificates</p>\n      <h1 class="h-serif" id="ct-h">'),):
    assert body.count(a) == 1, a
    body = body.replace(a, b)
write('certificates/index.html', title=title.split(' · ')[0], desc=desc, body=body, scripts=script + '\n')
