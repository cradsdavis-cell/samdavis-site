"""Where the Restless Optimist page scripts read from and write to.

  _src/<path>   the page as its own script writes it (scripts/build-essay-*.py,
                scripts/build-guides.py, scripts/build-newsletter-index.mjs, the letter's
                web copy from the second brain, scripts/certificate-page.js). Never served.
  <path>        the page the site serves: the same words in the Restless Optimist shell.

With --check nothing is written: every page is built in memory and compared with the file
on disk, and the stale ones are listed (tests/roPages.test.js runs this).
"""
import pathlib, sys
from live import live

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
SRC = ROOT / '_src'
CHECK = '--check' in sys.argv
stale, written = [], []


def src(path):
    return (SRC / path).read_text(encoding='utf-8')


def site(path, binary=False):
    f = ROOT / path
    return f.read_bytes() if binary else f.read_text(encoding='utf-8')


def _put(path, data):
    f = ROOT / path
    same = f.exists() and f.read_bytes() == data
    if CHECK:
        if not same:
            stale.append(path)
        return
    if not same:
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(data)
        written.append(path)


def put_page(path, html):
    """A page as a shell wrote it; it is put in live form (live.py) on the way out."""
    _put(path, live(html, path).encode('utf-8'))


def put_file(path, data):
    _put(path, data if isinstance(data, bytes) else data.encode('utf-8'))
