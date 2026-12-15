"""Flask / Jinja2 glue.

    from vx_css.flask_ext import init_app
    init_app(app, scan=["templates/**/*.html"], output="static/css/vx.css")

Templates:   {{ vx.css() | safe }}   {{ vx.js() | safe }}   {{ vx.field("email", type="email", error=errors.get("email")) | safe }}
"""
from .core import VX


def init_app(app, **kw):
    kw.setdefault("root", getattr(app, "root_path", "."))
    kw.setdefault("dev", bool(getattr(app, "debug", False)))
    vx = VX(**kw)
    app.jinja_env.globals["vx"] = vx
    return vx


def register_jinja(env, **kw):
    """For plain Jinja2 / FastAPI templates."""
    vx = VX(**kw)
    env.globals["vx"] = vx
    return vx
