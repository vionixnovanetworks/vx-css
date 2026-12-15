"""Django template tags.

settings.py:  INSTALLED_APPS += ["vx_css"]
              VX_CSS = {"scan": ["templates/**/*.html"], "output": "static/css/vx.css", "url": "/static/css/vx.css"}
template:     {% load vx_css %}  {% vx_css %}  {% vx_js %}  {% vx_field "email" type="email" error=form.email.errors.0 %}
"""
from django import template
from django.conf import settings
from django.utils.safestring import mark_safe

from ..core import VX

register = template.Library()
_vx = None


def _get() -> VX:
    global _vx
    if _vx is None:
        cfg = dict(getattr(settings, "VX_CSS", {}))
        cfg.setdefault("root", str(getattr(settings, "BASE_DIR", ".")))
        cfg.setdefault("dev", bool(getattr(settings, "DEBUG", False)))
        _vx = VX(**cfg)
    return _vx


@register.simple_tag
def vx_css():
    return mark_safe(_get().css())


@register.simple_tag
def vx_js(*which):
    return mark_safe(_get().js(*which))


@register.simple_tag
def vx_field(name, label="", type="text", value="", error="", required=False, **attrs):
    return mark_safe(VX.field(name, label, type, value, error, required, **attrs))
