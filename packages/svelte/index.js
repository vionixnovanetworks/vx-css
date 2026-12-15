// vx-css for Svelte / SvelteKit as plain actions:  <div use:vxChart={{ type: 'bar', labels, series }} />
// Load vx.css, vx.ui.js and vx.pro.js on the page first. Ordinary vx markup works as is.
const win = () => (typeof window !== 'undefined' ? window : {});

export function vxChart(node, cfg) {
  const draw = c => { const w = win(); if (!w.VXPro) return; if (node.__vxChart) node.__vxChart.update(c); else w.VXPro.chart(node, c); };
  draw(cfg);
  return { update: draw, destroy() { node.textContent = ''; } };
}
export function vxQr(node, value) {
  const set = v => node.setAttribute('data-vx-qr', v);
  set(value); return { update: set };
}
/** use:vxEvent={{ name: 'vx:otpcomplete', handler: e => ... }} */
export function vxEvent(node, { name, handler }) {
  let cur = { name, handler }; const fn = e => cur.handler && cur.handler(e);
  node.addEventListener(name, fn);
  return { update(n) { cur = n; }, destroy() { node.removeEventListener(name, fn); } };
}
export function toast(message, type = '') { const w = win(); if (w.VXUI) w.VXUI.toast(message, { type }); }
