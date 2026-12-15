// vx-css for React. No JSX, no build step: plain ESM that uses React.createElement.
// Load vx.css, vx.ui.js and vx.pro.js on the page first (see README). The vx behaviours attach themselves
// to anything React renders (vx-pro watches the DOM), so most vx markup works as is:
//   <button className="vx-btn" data-vx-drawer-open="#menu">Open</button>
// These helpers cover the cases where React state and vx need to talk to each other.
import * as React from 'react';

const g = () => (typeof window !== 'undefined' ? window : {});

/** Sets theme / dark mode and makes sure vx watches React's DOM changes. */
export function VxProvider({ theme, dark, children }) {
  React.useEffect(() => {
    const w = g();
    if (w.VXPro && w.VXPro.observe) w.VXPro.observe(true);
    if (w.VXUI) { if (theme !== undefined && w.VXUI.setTheme) w.VXUI.setTheme(theme || ''); if (dark !== undefined && w.VXUI.setDark) w.VXUI.setDark(!!dark); }
  }, [theme, dark]);
  return React.createElement(React.Fragment, null, children);
}

/** Subscribe to a vx event on a ref:  useVxEvent(ref, 'vx:otpcomplete', e => ...) */
export function useVxEvent(ref, name, handler) {
  const saved = React.useRef(handler);
  saved.current = handler;
  React.useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const fn = e => saved.current && saved.current(e);
    el.addEventListener(name, fn);
    return () => el.removeEventListener(name, fn);
  }, [ref, name]);
}

/** const toast = useToast();  toast('Saved', 'success') */
export function useToast() {
  return React.useCallback((msg, type) => { const w = g(); if (w.VXUI) w.VXUI.toast(msg, { type: type || '' }); }, []);
}

/** <VxChart type="line" labels={[...]} series={[{name, values}]} prefix="RM " /> redraws when props change. */
export function VxChart({ type = 'line', labels, series, values, value, max, title, height, prefix, suffix, legend, center, className, style }) {
  const ref = React.useRef(null);
  const cfg = { type, labels, series, values, value, max, title, height, prefix, suffix, legend, center };
  const key = JSON.stringify(cfg);
  React.useEffect(() => {
    const el = ref.current, w = g(); if (!el || !w.VXPro) return;
    if (el.__vxChart) el.__vxChart.update(cfg); else w.VXPro.chart(el, cfg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return React.createElement('div', { ref, className, style, role: 'img', 'aria-label': title || 'Chart' });
}

/** <VxQr value="https://..." size={180} ecc="M" /> */
export function VxQr({ value, size = 180, ecc = 'M', fg, bg, className, label }) {
  return React.createElement('div', { className, 'data-vx-qr': value, 'data-size': size, 'data-ecc': ecc, 'data-fg': fg, 'data-bg': bg, 'aria-label': label || 'QR code' });
}

/** Controlled drawer:  <VxDrawer open={open} onClose={() => setOpen(false)} side="right">...</VxDrawer> */
export function VxDrawer({ open, onClose, side = 'right', children, className, ...rest }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const d = ref.current; if (!d) return undefined;
    const onEvt = e => { if (e.detail && e.detail.open === false && onClose) onClose(); };
    d.addEventListener('vx:drawer', onEvt);
    if (open && !d.open) d.showModal(); else if (!open && d.open) d.close();
    return () => d.removeEventListener('vx:drawer', onEvt);
  }, [open, onClose]);
  return React.createElement('dialog', { ref, className: 'vx-drawer ' + (className || ''), 'data-side': side, ...rest }, children);
}

/** <VxOtp length={6} onComplete={code => ...} name="code" /> */
export function VxOtp({ length = 6, name = 'code', onComplete, onChange, className }) {
  const ref = React.useRef(null);
  useVxEvent(ref, 'vx:otp', e => { if (onChange) onChange(e.detail.value); });
  useVxEvent(ref, 'vx:otpcomplete', e => { if (onComplete) onComplete(e.detail.value); });
  return React.createElement('div', { ref, className, 'data-vx-otp': '', 'data-length': length, 'data-name': name });
}

/** <VxRating value={3} onChange={n => ...} /> */
export function VxRating({ value = 0, max = 5, readOnly, onChange, name, className }) {
  const ref = React.useRef(null);
  useVxEvent(ref, 'vx:rating', e => { if (onChange) onChange(e.detail.value); });
  return React.createElement('div', { ref, className, 'data-vx-rating': '', 'data-max': max, 'data-value': value, 'data-readonly': readOnly ? '' : undefined, 'data-name': name });
}

/** Render a vx-validated form:  <VxForm onSubmit={...} autosave="draft-key"> */
export function VxForm({ children, autosave, onSubmit, ...rest }) {
  return React.createElement('form', { 'data-vx-validate': '', noValidate: true, 'data-vx-autosave': autosave, onSubmit, ...rest }, children);
}

/** Send a 422 style error map {field: ['msg']} to the fields of a form: showServerErrors(formEl, errors) */
export function showServerErrors(form, errors) {
  const w = g(); if (!form || !errors || !w.VXPro) return;
  Object.keys(errors).forEach(name => {
    const f = form.elements[name]; if (!f) return;
    const msg = Array.isArray(errors[name]) ? errors[name][0] : errors[name];
    w.VXPro.forms.showError(f, String(msg));
  });
}
