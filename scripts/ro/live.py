"""A page written for a folder, turned into the form this site serves.

The Restless Optimist shells in this folder write a page the way the build folder did:
links relative to the page ("../../ro.css"), sections with a trailing slash. The site
serves clean, root-absolute addresses from two domains, restlessoptimist.co (the business)
and crads-ai.com (the software's docs, How it works and the download). live() makes that
change and nothing else:
  - every link and file reference becomes root-absolute (/about, /assets/x.jpg);
  - page links are clean: no index.html, no .html, no trailing slash;
  - links to the software's pages point at https://crads-ai.com;
  - every address written out in full as https://crads-ai.com/... (canonical, og:url,
    og:image, the JSON-LD blocks) moves to https://restlessoptimist.co, except the
    software's pages; email addresses are left alone;
  - a page with no canonical link gets one, unless it is marked noindex;
  - every page loads /lib/analytics.js.
It is the same code as make-live.py in the second brain's build folder, which wrote the
hand-built pages at the port (5 Dec 2026); keep the two in step while that folder is in use.
"""
import posixpath, re

RO = 'https://restlessoptimist.co'
CRADS = 'https://crads-ai.com'
PRODUCT = ('/docs', '/how-it-works', '/download')  # stay on crads-ai.com
ANALYTICS = '<script defer src="/lib/analytics.js"></script>\n'


def is_product(path):
    return any(path == p or path.startswith(p + '/') for p in PRODUCT)


def clean(path):
    """/about/index.html, /about/ and /about.html all become /about."""
    if path.endswith('/index.html'):
        path = path[:-len('index.html')]
    elif path.endswith('.html'):
        path = path[:-len('.html')]
    return path.rstrip('/') or '/'


def is_page(path):
    return path.endswith('/') or path.endswith('.html') or '.' not in posixpath.basename(path)


def place(path, tail=''):
    """A root-absolute path as the live site should link to it."""
    if is_page(path):
        path = clean(path)
        return (CRADS if is_product(path) else '') + path + tail
    return path + tail


def fix(url, page_dir):
    if not url or url.startswith(('#', 'mailto:', 'tel:', 'data:', 'javascript:', '//')):
        return url
    m = re.match(r'https?://(?:www\.)?crads-ai\.com(/[^?#]*)?(.*)$', url)
    if m:
        path, tail = m.group(1) or '/', m.group(2)
        if is_page(path):
            path = clean(path)
        return (CRADS if is_product(path) else RO) + ('' if path == '/' and not tail else path) + tail
    if re.match(r'[a-z][a-z0-9+.-]*:', url):
        return url
    m = re.match(r'([^?#]*)(.*)$', url)
    path, tail = m.group(1), m.group(2)
    if not path.startswith('/'):
        keep_slash = path.endswith('/') or path in ('.', '..')
        path = posixpath.normpath(posixpath.join('/', page_dir, path))
        if keep_slash and path != '/':
            path += '/'
    return place(path, tail)


ATTR = re.compile(r'\b(href|src|poster|data-src|action)="([^"]*)"')
FULL = re.compile(r'https?://(?:www\.)?crads-ai\.com(?:/[^"\'\s<>)\\]*)?')


def live(html, page):
    """html as a shell wrote it for `page` (a path like writing/x/index.html), in live form."""
    page_dir = posixpath.dirname(page)
    html = ATTR.sub(lambda m: f'{m.group(1)}="{fix(m.group(2), page_dir)}"', html)
    html = FULL.sub(lambda m: fix(m.group(0), page_dir), html)
    noindex = re.search(r'<meta\s+name="robots"\s+content="[^"]*noindex', html)
    if not noindex and 'rel="canonical"' not in html:
        title = re.search(r'</title>', html)
        assert title, f'no title in {page}'
        html = html[:title.end()] + f'\n<link rel="canonical" href="{RO + clean("/" + page)}">' + html[title.end():]
    head_end = html.index('</head>')
    html = html[:head_end] + ANALYTICS + html[head_end:]
    loose = re.findall(r'(?:href|src|poster|data-src|action)="(?!/|#|https?:|mailto:|tel:|data:)[^"]+"', html)
    assert not loose, f'{page}: relative references left: {loose[:5]}'
    return html
