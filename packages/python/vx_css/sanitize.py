"""vx HTML sanitiser for Python (standard library only).

Rebuilds the output from an allow-list, so nothing from the input is copied through unless it is
explicitly allowed. Use it on anything the vx editor (or any user) sends to your server before you
store or print it:

    from vx_css.sanitize import clean
    safe = clean(request.POST["body"])

Inline styles are dropped (the PHP version filters them instead). Checked against tests/sanitizer-corpus.json.
"""
from __future__ import annotations

import re
from html import escape
from html.parser import HTMLParser

TAGS = set("p h1 h2 h3 h4 ul ol li blockquote pre code strong em u s del ins sub sup mark a br hr span table thead tbody tfoot tr th td caption colgroup col figure figcaption img div kbd small abbr".split())
ALIAS = {"b": "strong", "i": "em", "strike": "s", "h5": "h4", "h6": "h4"}
DROP = set("script style iframe object embed noscript template svg math form input textarea select button title meta link head canvas audio video frame frameset applet base xmp plaintext noembed noframes".split())
VOID = {"br", "hr", "img", "col"}
KEEP_DIV = re.compile(r"(^|\s)(vx-pagebreak|vx-toc|vx-footnotes|vx-callout)(\s|$)")
KEEP_CLASS = re.compile(r"^(vx-[\w-]+|language-[\w-]+|mermaid|todo)$")


def _href(v: str):
    v = v.strip()
    if re.match(r"^(https?://|mailto:|tel:|/(?!/)|#)", v, re.I) and not re.search(r"[\x00-\x1f]", v):
        return v
    return None


def _src(v: str):
    v = v.strip()
    if re.match(r"^(https?://|/(?!/))", v, re.I):
        return v
    if re.match(r"^data:image/(png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+$", v, re.I):
        return v
    if not re.match(r"^([a-z][a-z0-9+.-]*:|//|\\\\)", v, re.I) and re.match(r"""^[^\s<>"']+$""", v):
        return v
    return None


class _Cleaner(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out: list[str] = []
        self.stack: list[str] = []
        self.drop_depth = 0
        self.drop_tag = ""

    # raw-text elements are handled by HTMLParser itself (CDATA mode for script/style); the rest are dropped by DROP
    def handle_starttag(self, tag, attrs):
        self._start(tag, attrs, False)

    def handle_startendtag(self, tag, attrs):
        self._start(tag, attrs, True)

    def _start(self, raw, attrs, selfclose):
        raw = raw.lower()
        if self.drop_depth:
            if raw == self.drop_tag and not selfclose and raw not in VOID:
                self.drop_depth += 1
            return
        if raw in DROP:
            if not selfclose and raw not in VOID:
                self.drop_depth, self.drop_tag = 1, raw
            return
        name = ALIAS.get(raw, raw)
        if name not in TAGS:
            return
        a = {}
        for k, v in attrs:
            k = k.lower()
            if k not in a:
                a[k] = v or ""
        cls = a.get("class", "")
        if re.search(r"(^|\s)vx-ui(\s|$)", cls):
            if not selfclose and name not in VOID:
                self.drop_depth, self.drop_tag = 1, raw
            return
        tag = "p" if name == "div" and not KEEP_DIV.search(cls) else name
        out = ""
        keep = [c for c in cls.split() if KEEP_CLASS.match(c)]
        if keep:
            out += ' class="%s"' % escape(" ".join(keep))
        if a.get("dir") in ("rtl", "ltr"):
            out += ' dir="%s"' % a["dir"]
        i = a.get("id", "")
        if re.match(r"^[A-Za-z][\w:-]{0,63}$", i) and not re.match(r"^(mso|docs-internal)", i, re.I):
            out += ' id="%s"' % escape(i)
        if tag == "a":
            h = _href(a["href"]) if "href" in a else None
            if h:
                out += ' href="%s" rel="noopener noreferrer nofollow"' % escape(h)
        elif tag == "img":
            s = _src(a["src"]) if "src" in a else None
            if s is None:
                return
            out += ' src="%s" alt="%s"' % (escape(s), escape(a.get("alt", "")[:300]))
            for k in ("width", "height"):
                if re.match(r"^\d{1,4}$", a.get(k, "")):
                    out += ' %s="%s"' % (k, a[k])
            out += ' loading="lazy"'
        elif tag in ("td", "th"):
            for k in ("colspan", "rowspan"):
                if re.match(r"^\d{1,2}$", a.get(k, "")) and int(a[k]) > 1:
                    out += ' %s="%s"' % (k, a[k])
            if a.get("scope") in ("row", "col"):
                out += ' scope="%s"' % a["scope"]
        elif tag in ("ol", "ul"):
            if re.match(r"^-?\d{1,6}$", a.get("start", "")):
                out += ' start="%s"' % a["start"]
        self.out.append("<%s%s>" % (tag, out))
        if tag not in VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        raw = tag.lower()
        if self.drop_depth:
            if raw == self.drop_tag:
                self.drop_depth -= 1
            return
        name = ALIAS.get(raw, raw)
        if name not in TAGS or name in VOID:
            return
        if name == "div" and "p" in self.stack:
            name = "p" if name not in self.stack else name
        if name not in self.stack:
            # a plain <div> that became <p>
            name = "p" if (raw == "div" and "p" in self.stack) else None
            if name is None:
                return
        while self.stack:
            t = self.stack.pop()
            self.out.append("</%s>" % t)
            if t == name:
                break

    def handle_data(self, data):
        if not self.drop_depth:
            self.out.append(escape(data.replace("​", ""), quote=False))

    def handle_comment(self, data):
        pass

    def handle_decl(self, decl):
        pass

    def handle_pi(self, data):
        pass

    def unknown_decl(self, data):
        pass


def clean(html: str) -> str:
    """Return a safe HTML fragment."""
    p = _Cleaner()
    p.feed(str(html or ""))
    p.close()
    while p.stack:
        p.out.append("</%s>" % p.stack.pop())
    return "".join(p.out).strip()
