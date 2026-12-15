"""Framework-neutral helpers: build the CSS, print the <link>/<script> tags, render form fields."""
from __future__ import annotations

import glob
import os
import shutil
import subprocess
import time
from html import escape
from typing import Iterable, Optional


class VX:
    """
    vx = VX(root=BASE_DIR, scan=["templates/**/*.html"], output="static/css/vx.css", url="/static/css/vx.css")
    vx.css()      -> '<link rel="stylesheet" href="/static/css/vx.css?v=1733900000">' (rebuilds first when in dev mode)
    vx.js()       -> the vx.ui.js / vx.pro.js script tags

    The CSS is produced by the vx Node CLI (`node bin/vx.js build`). In production run `vx build` once in your
    deploy step and leave dev=False: the helper then only prints the link.
    """

    def __init__(self, root: str = ".", scan: Optional[Iterable[str]] = None, output: str = "static/css/vx.css",
                 url: str = "/static/css/vx.css", js_url: str = "/static/js/", vx_home: Optional[str] = None,
                 dev: Optional[bool] = None, check_every: float = 1.0, node: str = "node"):
        self.root = os.path.abspath(root)
        self.scan = list(scan or ["templates/**/*.html", "**/templates/**/*.html"])
        self.output = os.path.join(self.root, output)
        self.url = url
        self.js_url = js_url if js_url.endswith("/") else js_url + "/"
        self.vx_home = vx_home or os.environ.get("VX_HOME") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
        self.dev = (os.environ.get("VX_DEV") == "1") if dev is None else dev
        self.check_every = check_every
        self.node = node
        self._last_check = 0.0

    # ---- build -----------------------------------------------------------------
    def files(self):
        seen = []
        for pat in self.scan:
            seen.extend(glob.glob(os.path.join(self.root, pat), recursive=True))
        return sorted(set(seen))

    def stale(self) -> bool:
        if not os.path.exists(self.output):
            return True
        out_m = os.path.getmtime(self.output)
        return any(os.path.getmtime(f) > out_m for f in self.files())

    def build(self) -> bool:
        """Run `vx build`. Returns True when the CSS file now exists."""
        cli = os.path.join(self.vx_home, "bin", "vx.js")
        if not shutil.which(self.node) or not os.path.exists(cli):
            return os.path.exists(self.output)
        cfg = os.path.join(self.root, "vx.config.json")
        cmd = [self.node, cli, "build"] + (["--config=" + cfg] if os.path.exists(cfg) else [])
        try:
            subprocess.run(cmd, cwd=self.root, check=True, capture_output=True, timeout=60)
        except (subprocess.SubprocessError, OSError):
            pass
        return os.path.exists(self.output)

    # ---- template output ---------------------------------------------------------
    def css_url(self) -> str:
        if self.dev and time.time() - self._last_check >= self.check_every:
            self._last_check = time.time()
            if self.stale():
                self.build()
        v = ""
        if os.path.exists(self.output):
            v = "?v=%d" % os.path.getmtime(self.output)
        return self.url + v

    def css(self) -> str:
        return '<link rel="stylesheet" href="%s">' % escape(self.css_url(), quote=True)

    def js(self, *which: str) -> str:
        names = which or ("ui", "pro")
        ok = {"ui": "vx.ui.js", "pro": "vx.pro.js"}
        return "".join('<script src="%s%s" defer></script>' % (escape(self.js_url, quote=True), ok[n]) for n in names if n in ok)

    # ---- forms ---------------------------------------------------------------------
    @staticmethod
    def field(name: str, label: str = "", type: str = "text", value="", error="", required=False, **attrs) -> str:
        """One vx form field, with the error message wired for screen readers (server side validation)."""
        fid = attrs.pop("id", "f-" + name)
        extra = "".join(' %s="%s"' % (k.replace("_", "-"), escape(str(v), quote=True)) for k, v in attrs.items() if v is not False and v is not None)
        eid = fid + "-error"
        inv = ' aria-invalid="true" aria-describedby="%s"' % eid if error else ""
        if type == "textarea":
            ctl = '<textarea class="vx-input" id="%s" name="%s"%s%s%s>%s</textarea>' % (fid, escape(name), " required" if required else "", inv, extra, escape(str(value or "")))
        else:
            ctl = '<input class="vx-input" id="%s" name="%s" type="%s" value="%s"%s%s%s>' % (fid, escape(name), escape(type), escape(str(value if value is not None else ""), quote=True), " required" if required else "", inv, extra)
        err = '<div class="vx-field-error" id="%s" role="alert">%s</div>' % (eid, escape(str(error))) if error else ""
        lab = '<label class="vx-label" for="%s">%s</label>' % (fid, escape(label or name.replace("_", " ").title()))
        return '<div class="vx-field%s">%s%s%s</div>' % (" has-error" if error else "", lab, ctl, err)

    @staticmethod
    def errors_json(errors: dict) -> dict:
        """Shape a validation error dict the way vx's data-post forms expect it (HTTP 422)."""
        return {"message": "Please fix the highlighted fields.", "errors": {k: (v if isinstance(v, list) else [str(v)]) for k, v in errors.items()}}
