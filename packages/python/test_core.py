import os, sys, tempfile, time, types
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vx_css.core import VX
ok = True
def check(n, c):
    global ok; print(("PASS " if c else "FAIL ") + n); ok = ok and bool(c)
tmp = tempfile.mkdtemp(); os.makedirs(tmp + "/templates"); open(tmp + "/templates/a.html", "w").write('<div class="p-4 m-7 rounded-lg"></div>')
home = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
cfgjson = '{"content":["templates/**/*.html"],"output":"static/css/vx.css"}'
open(tmp + "/vx.config.json", "w").write(cfgjson)
vx = VX(root=tmp, scan=["templates/**/*.html"], output="static/css/vx.css", url="/static/css/vx.css", vx_home=home, dev=True, check_every=0)
tag = vx.css()
check("dev: builds the css on first request", os.path.exists(tmp + "/static/css/vx.css") and "m-7" in open(tmp + "/static/css/vx.css").read().replace("\\", ""))
check("link tag has cache buster", '?v=' in tag and tag.startswith('<link rel="stylesheet" href="/static/css/vx.css'))
time.sleep(1.1); open(tmp + "/templates/b.html", "w").write('<p class="mt-11"></p>'); vx.css()
check("dev: rebuilds when a template changes", "mt-11" in open(tmp + "/static/css/vx.css").read().replace("\\", ""))
vp = VX(root=tmp, scan=["templates/**/*.html"], output="static/css/vx.css", vx_home=home, dev=False)
time.sleep(1.1); open(tmp + "/templates/c.html", "w").write('<p class="mb-13"></p>'); vp.css()
check("production: never rebuilds", "mb-13" not in open(tmp + "/static/css/vx.css").read().replace("\\", ""))
check("js tags", vx.js() == '<script src="/static/js/vx.ui.js" defer></script><script src="/static/js/vx.pro.js" defer></script>')
f = VX.field("email", "Email", "email", 'a"b', "Bad <email>", True, maxlength=50)
check("field escapes + wires aria", 'value="a&quot;b"' in f and "Bad &lt;email&gt;" in f and 'aria-invalid="true"' in f and 'maxlength="50"' in f and "has-error" in f)
check("errors_json shape", VX.errors_json({"a": "x"})["errors"] == {"a": ["x"]})
# jinja2 integration
import jinja2
from vx_css.flask_ext import register_jinja
env = jinja2.Environment(autoescape=True); v2 = register_jinja(env, root=tmp, scan=["templates/**/*.html"], output="static/css/vx.css", vx_home=home, dev=False)
out = env.from_string("{{ vx.css() | safe }}|{{ vx.field('n', error='e') | safe }}").render()
check("jinja2 global works", out.startswith('<link rel="stylesheet"') and 'vx-field-error' in out)
# django tags with a stub django
dj = types.ModuleType("django"); tpl = types.ModuleType("django.template")
class Lib:
    def simple_tag(self, f): return f
tpl.Library = Lib; dj.template = tpl
conf = types.ModuleType("django.conf"); conf.settings = types.SimpleNamespace(VX_CSS={"scan": ["templates/**/*.html"], "output": "static/css/vx.css", "vx_home": home}, BASE_DIR=tmp, DEBUG=False)
us = types.ModuleType("django.utils"); sf = types.ModuleType("django.utils.safestring"); sf.mark_safe = lambda s: s
sys.modules.update({"django": dj, "django.template": tpl, "django.conf": conf, "django.utils": us, "django.utils.safestring": sf})
import importlib; t = importlib.import_module("vx_css.templatetags.vx_css")
check("django tag renders link", t.vx_css().startswith("<link") and "vx_field" in dir(t))
check("django field tag", "vx-input" in t.vx_field("name"))
sys.exit(0 if ok else 1)
