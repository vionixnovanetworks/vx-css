// vx-css for Vue 3. Plain ESM, no build step:   app.use(VxCss)
// Load vx.css, vx.ui.js and vx.pro.js on the page first. vx-pro watches the DOM, so ordinary vx markup works in templates as is.
import { h, ref, onMounted, onBeforeUnmount, watch, defineComponent } from 'vue';

const win = () => (typeof window !== 'undefined' ? window : {});

export const VxChart = defineComponent({
  name: 'VxChart',
  props: { type: { type: String, default: 'line' }, labels: Array, series: Array, values: Array, value: Number, max: Number, title: String, height: Number, prefix: String, suffix: String, legend: { type: Boolean, default: true }, center: String },
  setup(props) {
    const el = ref(null);
    const cfg = () => ({ type: props.type, labels: props.labels, series: props.series, values: props.values, value: props.value, max: props.max, title: props.title, height: props.height, prefix: props.prefix, suffix: props.suffix, legend: props.legend, center: props.center });
    const draw = () => { const w = win(); if (!el.value || !w.VXPro) return; if (el.value.__vxChart) el.value.__vxChart.update(cfg()); else w.VXPro.chart(el.value, cfg()); };
    onMounted(draw); watch(() => JSON.stringify(cfg()), draw);
    return () => h('div', { ref: el, role: 'img', 'aria-label': props.title || 'Chart' });
  }
});

export const VxQr = defineComponent({
  name: 'VxQr',
  props: { value: { type: String, required: true }, size: { type: Number, default: 180 }, ecc: { type: String, default: 'M' }, fg: String, bg: String },
  setup(props) { return () => h('div', { 'data-vx-qr': props.value, 'data-size': props.size, 'data-ecc': props.ecc, 'data-fg': props.fg, 'data-bg': props.bg, 'aria-label': 'QR code' }); }
});

export const VxDrawer = defineComponent({
  name: 'VxDrawer',
  props: { modelValue: Boolean, side: { type: String, default: 'right' } },
  emits: ['update:modelValue'],
  setup(props, { slots, emit }) {
    const el = ref(null);
    const sync = () => { const d = el.value; if (!d) return; if (props.modelValue && !d.open) d.showModal(); else if (!props.modelValue && d.open) d.close(); };
    const onEvt = e => { if (e.detail && e.detail.open === false) emit('update:modelValue', false); };
    onMounted(() => { el.value.addEventListener('vx:drawer', onEvt); sync(); });
    onBeforeUnmount(() => el.value && el.value.removeEventListener('vx:drawer', onEvt));
    watch(() => props.modelValue, sync);
    return () => h('dialog', { ref: el, class: 'vx-drawer', 'data-side': props.side }, slots.default && slots.default());
  }
});

export const VxOtp = defineComponent({
  name: 'VxOtp',
  props: { length: { type: Number, default: 6 }, name: { type: String, default: 'code' } },
  emits: ['change', 'complete'],
  setup(props, { emit }) {
    const el = ref(null);
    onMounted(() => { el.value.addEventListener('vx:otp', e => emit('change', e.detail.value)); el.value.addEventListener('vx:otpcomplete', e => emit('complete', e.detail.value)); });
    return () => h('div', { ref: el, 'data-vx-otp': '', 'data-length': props.length, 'data-name': props.name });
  }
});

export function useToast() { return (msg, type = '') => { const w = win(); if (w.VXUI) w.VXUI.toast(msg, { type }); }; }
export function showServerErrors(form, errors) { const w = win(); if (!form || !errors || !w.VXPro) return; Object.keys(errors).forEach(n => { const f = form.elements[n]; if (f) w.VXPro.forms.showError(f, String(Array.isArray(errors[n]) ? errors[n][0] : errors[n])); }); }

export default {
  install(app) {
    app.component('VxChart', VxChart); app.component('VxQr', VxQr); app.component('VxDrawer', VxDrawer); app.component('VxOtp', VxOtp);
    const w = win(); if (w.VXPro && w.VXPro.observe) w.VXPro.observe(true);
  }
};
