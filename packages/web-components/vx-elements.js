// Custom elements for frameworks that have no wrapper package (Angular, Lit, Solid, plain HTML).
//   <script src="vx.pro.js" defer></script><script src="vx-elements.js" defer></script>
//   <vx-chart type="bar" labels='["a","b"]' series='[{"name":"x","values":[1,2]}]'></vx-chart>
//   <vx-qr value="https://example.com" size="160"></vx-qr>
//   <vx-counter value="1200" prefix="RM "></vx-counter>
(function () {
  'use strict';
  function json(s) { try { return JSON.parse(s); } catch (e) { return undefined; } }
  class VxChart extends HTMLElement {
    static get observedAttributes() { return ['type', 'labels', 'series', 'values', 'value', 'max', 'title', 'height', 'prefix', 'suffix', 'legend', 'center']; }
    connectedCallback() { this.draw(); }
    attributeChangedCallback() { if (this.isConnected) this.draw(); }
    draw() {
      if (!window.VXPro) return;
      const a = n => this.getAttribute(n);
      const cfg = { type: a('type') || 'line', labels: json(a('labels')) || [], series: json(a('series')), values: json(a('values')), value: a('value'), max: a('max'), title: a('title'), height: a('height'), prefix: a('prefix'), suffix: a('suffix'), legend: a('legend'), center: a('center') };
      if (!this.__vxChart) window.VXPro.chart(this, cfg); else this.__vxChart.update(cfg);
    }
  }
  class VxQr extends HTMLElement {
    static get observedAttributes() { return ['value', 'size', 'ecc', 'fg', 'bg']; }
    connectedCallback() { this.sync(); }
    attributeChangedCallback() { this.sync(); }
    sync() {
      ['size', 'ecc', 'fg', 'bg'].forEach(k => { const v = this.getAttribute(k); if (v !== null) this.setAttribute('data-' + k, v); });
      const v = this.getAttribute('value'); if (v !== null) this.setAttribute('data-vx-qr', v);
      if (window.VXPro) window.VXPro.mount(this);
    }
  }
  class VxCounter extends HTMLElement {
    connectedCallback() { this.setAttribute('data-vx-counter', this.getAttribute('value') || '0'); ['prefix', 'suffix', 'decimals', 'duration'].forEach(k => { const v = this.getAttribute(k); if (v !== null) this.setAttribute('data-' + k, v); }); if (window.VXPro) window.VXPro.mount(this); }
  }
  [['vx-chart', VxChart], ['vx-qr', VxQr], ['vx-counter', VxCounter]].forEach(p => { if (!customElements.get(p[0])) customElements.define(p[0], p[1]); });
})();
